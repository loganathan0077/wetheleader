import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { S3Client, PutObjectCommand, GetObjectCommand } from 'npm:@aws-sdk/client-s3@3';
import { getSignedUrl } from 'npm:@aws-sdk/s3-request-presigner@3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_PHOTO_SIZE_BYTES = 700 * 1024; // 700 KB
const MAX_EVIDENCE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_PHOTOS_PER_COMPLAINT = 5;
const MAX_EVIDENCE_PER_UPDATE = 2;

function getR2Client() {
  const endpoint = Deno.env.get('R2_ENDPOINT');
  const accessKeyId = Deno.env.get('R2_ACCESS_KEY_ID');
  const secretAccessKey = Deno.env.get('R2_SECRET_ACCESS_KEY');

  if (!endpoint || !accessKeyId || !secretAccessKey) {
    throw new Error('R2 secrets are not configured on the server.');
  }

  return new S3Client({
    region: 'auto',
    endpoint,
    credentials: { accessKeyId, secretAccessKey },
  });
}

function isValidServiceKey(token: string): { valid: boolean; reason?: string } {
  if (!token) return { valid: false, reason: 'missing' };
  if (token.startsWith('sb_publishable_')) {
    return { valid: false, reason: 'publishable-key-not-allowed' };
  }
  if (token.startsWith('sb_secret_')) {
    return { valid: true };
  }
  const parts = token.split('.');
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
      const role = String(payload?.role || 'unknown');
      return role === 'service_role'
        ? { valid: true }
        : { valid: false, reason: `jwt-role-${role}` };
    } catch {
      return { valid: false, reason: 'unparseable-jwt' };
    }
  }
  return { valid: false, reason: 'unrecognized-key-format' };
}

function jsonResponse(payload: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const action = body?.action;
    const bucket = Deno.env.get('R2_BUCKET_NAME') || Deno.env.get('R2_BUCKET') || 'wetheleader-uploads';
    const r2 = getR2Client();

    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') || '';
    const supabaseServiceKey =
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || Deno.env.get('SERVICE_ROLE_KEY') || '';

    if (action === 'upload') {
      const complaintNumber = String(body?.complaint_number || '').replace(/[^a-zA-Z0-9_-]/g, '');
      const filename = String(body?.filename || 'photo.jpg').replace(/[^a-zA-Z0-9._-]/g, '_');
      const contentType = String(body?.content_type || '');
      const fileSize = Number(body?.file_size || 0);

      if (!complaintNumber || !/^WTL-\d{4}-\d{4,}$/i.test(complaintNumber)) {
        return jsonResponse({ error: 'Valid complaint_number is required' }, 400);
      }
      if (!ALLOWED_IMAGE_TYPES.has(contentType)) {
        return jsonResponse({ error: 'Unsupported image type' }, 400);
      }
      if (fileSize <= 0 || fileSize > MAX_PHOTO_SIZE_BYTES) {
        return jsonResponse({ error: 'Photo exceeds 700 KB limit' }, 400);
      }
      if (!supabaseUrl || !supabaseServiceKey) {
        console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in Edge Function env');
        return jsonResponse({ error: 'Server database configuration error' }, 500);
      }

      const keyCheck = isValidServiceKey(supabaseServiceKey);
      if (!keyCheck.valid) {
        console.error(`Invalid service key in Edge Function env: ${keyCheck.reason}`);
        return jsonResponse(
          { error: 'Server database configuration error', details: `Invalid service key (${keyCheck.reason})` },
          500
        );
      }

      // Enforce max 5 photos per complaint on the server side using Service Role client
      const adminClient = createClient(supabaseUrl, supabaseServiceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data: complaintRow, error: lookupErr } = await adminClient
        .from('wtl_complaints')
        .select('id')
        .eq('complaint_number', complaintNumber)
        .maybeSingle();

      if (lookupErr) {
        console.error('wtl_complaints lookup error:', lookupErr.message);
        return jsonResponse({ error: 'Database lookup failed', details: lookupErr.message }, 500);
      }

      if (!complaintRow) {
        return jsonResponse(
          { error: 'Complaint record not found', complaint_number: complaintNumber },
          404
        );
      }

      const { count, error: countErr } = await adminClient
        .from('wtl_complaint_attachments')
        .select('id', { count: 'exact', head: true })
        .eq('complaint_id', complaintRow.id);

      if (countErr) {
        console.error('wtl_complaint_attachments count error:', countErr.message);
        return jsonResponse({ error: 'Attachment count check failed' }, 500);
      }

      if ((count ?? 0) >= MAX_PHOTOS_PER_COMPLAINT) {
        return jsonResponse(
          { error: `Maximum ${MAX_PHOTOS_PER_COMPLAINT} photos allowed per complaint` },
          400
        );
      }

      const objectKey = `complaints/${complaintNumber}/${Date.now()}_${filename}`;
      const command = new PutObjectCommand({
        Bucket: bucket,
        Key: objectKey,
        ContentType: contentType,
      });

      const uploadUrl = await getSignedUrl(r2, command, { expiresIn: 300 });
      return jsonResponse({ uploadUrl, storagePath: `r2:${objectKey}` }, 200);
    }

    if (action === 'download') {
      const authHeader = req.headers.get('Authorization') || '';
      const userClient = createClient(supabaseUrl, supabaseAnonKey, {
        global: { headers: { Authorization: authHeader } },
      });

      const { data: userData, error: authError } = await userClient.auth.getUser();
      if (authError || !userData?.user) {
        return jsonResponse({ error: 'Unauthorized' }, 401);
      }

      // Verify actual admin role/permission via existing public.is_admin()
      const { data: isAdmin, error: roleError } = await userClient.rpc('is_admin');
      if (roleError || isAdmin !== true) {
        return jsonResponse({ error: 'Forbidden: Admin access required' }, 403);
      }

      const rawPath = String(body?.storage_path || '');
      const objectKey = rawPath.startsWith('r2:') ? rawPath.slice(3) : rawPath;
      if (!objectKey || !objectKey.startsWith('complaints/') || objectKey.includes('..')) {
        return jsonResponse({ error: 'Invalid storage_path' }, 400);
      }

      // Ensure the requested key belongs to an actual complaint attachment record
      if (supabaseUrl && supabaseServiceKey) {
        const adminClient = createClient(supabaseUrl, supabaseServiceKey);
        const { data: attRow } = await adminClient
          .from('wtl_complaint_attachments')
          .select('id')
          .eq('storage_path', `r2:${objectKey}`)
          .maybeSingle();

        if (!attRow) {
          return jsonResponse({ error: 'Attachment record not found' }, 404);
        }
      }

      const command = new GetObjectCommand({
        Bucket: bucket,
        Key: objectKey,
      });

      const signedUrl = await getSignedUrl(r2, command, { expiresIn: 900 });
      return jsonResponse({ signedUrl }, 200);
    }

    if (action === 'upload_evidence') {
      const authHeader = req.headers.get('Authorization') || '';
      const userClient = createClient(supabaseUrl, supabaseAnonKey, {
        global: { headers: { Authorization: authHeader } },
      });

      const { data: userData, error: authError } = await userClient.auth.getUser();
      if (authError || !userData?.user) {
        return jsonResponse({ error: 'Unauthorized' }, 401);
      }

      const { data: isAdmin, error: roleError } = await userClient.rpc('is_admin');
      if (roleError || isAdmin !== true) {
        return jsonResponse({ error: 'Forbidden: Admin access required' }, 403);
      }

      const complaintNumber = String(body?.complaint_number || '').replace(/[^a-zA-Z0-9_-]/g, '');
      const updateId = String(body?.update_id || '').replace(/[^a-zA-Z0-9_-]/g, '');
      const filename = String(body?.filename || 'evidence.jpg').replace(/[^a-zA-Z0-9._-]/g, '_');
      const contentType = String(body?.content_type || '');
      const fileSize = Number(body?.file_size || 0);

      if (!complaintNumber || !/^WTL-\d{4}-\d{4,}$/i.test(complaintNumber)) {
        return jsonResponse({ error: 'Valid complaint_number is required' }, 400);
      }
      if (!ALLOWED_IMAGE_TYPES.has(contentType)) {
        return jsonResponse({ error: 'Unsupported image type' }, 400);
      }
      if (fileSize <= 0 || fileSize > MAX_EVIDENCE_SIZE_BYTES) {
        return jsonResponse({ error: 'Photo exceeds 5 MB limit' }, 400);
      }

      if (supabaseUrl && supabaseServiceKey && updateId) {
        const adminClient = createClient(supabaseUrl, supabaseServiceKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { count, error: countErr } = await adminClient
          .from('wtl_complaint_attachments')
          .select('id', { count: 'exact', head: true })
          .eq('update_id', updateId)
          .eq('is_action_evidence', true);

        if (countErr) {
          return jsonResponse({ error: 'Evidence count check failed' }, 500);
        }
        if ((count ?? 0) >= MAX_EVIDENCE_PER_UPDATE) {
          return jsonResponse(
            { error: `Maximum ${MAX_EVIDENCE_PER_UPDATE} evidence photos allowed per update` },
            400
          );
        }
      }

      const folder = updateId || 'draft';
      const objectKey = `complaints/${complaintNumber}/action-evidence/${folder}/${Date.now()}_${filename}`;
      const command = new PutObjectCommand({
        Bucket: bucket,
        Key: objectKey,
        ContentType: contentType,
      });

      const uploadUrl = await getSignedUrl(r2, command, { expiresIn: 300 });
      return jsonResponse({ uploadUrl, storagePath: `r2:${objectKey}` }, 200);
    }

    if (action === 'upload_leadership_photo') {
      const authHeader = req.headers.get('Authorization') || '';
      const userClient = createClient(supabaseUrl, supabaseAnonKey, {
        global: { headers: { Authorization: authHeader } },
      });

      const { data: userData, error: authError } = await userClient.auth.getUser();
      if (authError || !userData?.user) {
        return jsonResponse({ error: 'Unauthorized' }, 401);
      }

      const { data: isAdmin, error: roleError } = await userClient.rpc('is_admin');
      if (roleError || isAdmin !== true) {
        return jsonResponse({ error: 'Forbidden: Admin access required' }, 403);
      }

      const profileId = String(body?.profile_id || 'new').replace(/[^a-zA-Z0-9_-]/g, '');
      const filename = String(body?.filename || 'photo.jpg').replace(/[^a-zA-Z0-9._-]/g, '_');
      const contentType = String(body?.content_type || '');
      const fileSize = Number(body?.file_size || 0);

      if (!ALLOWED_IMAGE_TYPES.has(contentType)) {
        return jsonResponse({ error: 'Unsupported image type' }, 400);
      }
      if (fileSize <= 0 || fileSize > MAX_EVIDENCE_SIZE_BYTES) {
        return jsonResponse({ error: 'Photo exceeds 5 MB limit' }, 400);
      }

      const objectKey = `leadership/${profileId}/${Date.now()}_${filename}`;
      const command = new PutObjectCommand({
        Bucket: bucket,
        Key: objectKey,
        ContentType: contentType,
      });

      const uploadUrl = await getSignedUrl(r2, command, { expiresIn: 300 });
      return jsonResponse({ uploadUrl, storagePath: `r2:${objectKey}` }, 200);
    }

    if (action === 'upload_activity_photo') {
      const authHeader = req.headers.get('Authorization') || '';
      const userClient = createClient(supabaseUrl, supabaseAnonKey, {
        global: { headers: { Authorization: authHeader } },
      });

      const { data: userData, error: authError } = await userClient.auth.getUser();
      if (authError || !userData?.user) {
        return jsonResponse({ error: 'Unauthorized' }, 401);
      }

      const { data: isAdmin, error: roleError } = await userClient.rpc('is_admin');
      if (roleError || isAdmin !== true) {
        return jsonResponse({ error: 'Forbidden: Admin access required' }, 403);
      }

      const activityId = String(body?.activity_id || 'new').replace(/[^a-zA-Z0-9_-]/g, '');
      const filename = String(body?.filename || 'photo.jpg').replace(/[^a-zA-Z0-9._-]/g, '_');
      const contentType = String(body?.content_type || '');
      const fileSize = Number(body?.file_size || 0);

      if (!ALLOWED_IMAGE_TYPES.has(contentType)) {
        return jsonResponse({ error: 'Unsupported image type' }, 400);
      }
      if (fileSize <= 0 || fileSize > MAX_EVIDENCE_SIZE_BYTES) {
        return jsonResponse({ error: 'Photo exceeds 5 MB limit' }, 400);
      }

      const objectKey = `activities/${activityId}/${Date.now()}_${filename}`;
      const command = new PutObjectCommand({
        Bucket: bucket,
        Key: objectKey,
        ContentType: contentType,
      });

      const uploadUrl = await getSignedUrl(r2, command, { expiresIn: 300 });
      return jsonResponse({ uploadUrl, storagePath: `r2:${objectKey}` }, 200);
    }

    if (action === 'public_leadership_photo') {
      const rawPath = String(body?.storage_path || '');
      const objectKey = rawPath.startsWith('r2:') ? rawPath.slice(3) : rawPath;
      if (!objectKey || !objectKey.startsWith('leadership/') || objectKey.includes('..')) {
        return jsonResponse({ error: 'Invalid leadership storage_path' }, 400);
      }

      const publicBase = (
        Deno.env.get('R2_PUBLIC_URL') ||
        Deno.env.get('R2_PUBLIC_DOMAIN') ||
        ''
      ).trim().replace(/\/+$/, '');

      if (publicBase) {
        return jsonResponse({ signedUrl: `${publicBase}/${objectKey}`, isPublic: true }, 200);
      }

      const command = new GetObjectCommand({
        Bucket: bucket,
        Key: objectKey,
      });
      const signedUrl = await getSignedUrl(r2, command, { expiresIn: 3600 });
      return jsonResponse({ signedUrl, isPublic: false }, 200);
    }

    if (action === 'public_evidence_download') {
      const rawPath = String(body?.storage_path || '');
      const objectKey = rawPath.startsWith('r2:') ? rawPath.slice(3) : rawPath;
      if (!objectKey || !objectKey.startsWith('complaints/') || objectKey.includes('..')) {
        return jsonResponse({ error: 'Invalid storage_path' }, 400);
      }
      if (!supabaseUrl || !supabaseServiceKey) {
        return jsonResponse({ error: 'Server database configuration error' }, 500);
      }

      const adminClient = createClient(supabaseUrl, supabaseServiceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data: attRow } = await adminClient
        .from('wtl_complaint_attachments')
        .select('id, is_action_evidence, is_published')
        .eq('storage_path', `r2:${objectKey}`)
        .eq('is_action_evidence', true)
        .eq('is_published', true)
        .maybeSingle();

      if (!attRow) {
        return jsonResponse({ error: 'Published evidence not found' }, 404);
      }

      const command = new GetObjectCommand({
        Bucket: bucket,
        Key: objectKey,
      });
      const signedUrl = await getSignedUrl(r2, command, { expiresIn: 900 });
      return jsonResponse({ signedUrl }, 200);
    }

    return jsonResponse({ error: 'Invalid action' }, 400);
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Internal error' },
      500
    );
  }
});
