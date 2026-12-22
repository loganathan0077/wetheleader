import fs from 'node:fs';
import path from 'node:path';

interface LeadershipRow {
  id: string;
  full_name_ta: string;
  full_name_en?: string | null;
  designation_ta: string;
  designation_en?: string | null;
  photo_url?: string | null;
  facebook_url?: string | null;
  instagram_url?: string | null;
  x_url?: string | null;
  linkedin_url?: string | null;
  youtube_url?: string | null;
}

const CANONICAL_URL = 'https://www.wetheleaderskkd.in/nirvagigal';
const SITE_URL = 'https://www.wetheleaderskkd.in';
const DEFAULT_OG_IMAGE = `${SITE_URL}/we-the-leader-logo.jpg`;
const PAGE_TITLE = 'நிர்வாகிகள் | WE THE LEADERS – கிணத்துக்கடவு';
const PAGE_DESCRIPTION =
  'வீ த லீடர்ஸ் கிணத்துக்கடவு அமைப்பின் நிர்வாகிகள், பொறுப்பாளர்கள் மற்றும் சமூகப் பணியில் ஈடுபடும் தலைவர்களின் விவரங்களை அறிந்துகொள்ளுங்கள்.';

function isValidHttpsUrl(url?: string | null): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function readIndexHtml(): string {
  const candidates = [
    path.resolve(process.cwd(), 'dist', 'index.html'),
    path.resolve(process.cwd(), 'index.html'),
  ];
  for (const filePath of candidates) {
    if (fs.existsSync(filePath)) {
      return fs.readFileSync(filePath, 'utf-8');
    }
  }
  return '<!doctype html><html lang="ta"><head></head><body><div id="root"></div></body></html>';
}

async function fetchPublishedProfiles(): Promise<LeadershipRow[]> {
  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '';
  const supabaseKey =
    process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '';

  if (!supabaseUrl || !supabaseKey) return [];

  try {
    const endpoint = `${supabaseUrl.replace(/\/$/, '')}/rest/v1/wtl_leadership_profiles?select=id,full_name_ta,full_name_en,designation_ta,designation_en,photo_url,facebook_url,instagram_url,x_url,linkedin_url,youtube_url&is_published=eq.true&order=display_order.asc`;
    const resp = await fetch(endpoint, {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        Accept: 'application/json',
      },
    });
    if (!resp.ok) return [];
    const data = await resp.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export default async function handler(_req: any, res: any) {
  const [htmlShell, profiles] = await Promise.all([
    Promise.resolve(readIndexHtml()),
    fetchPublishedProfiles(),
  ]);

  const orgSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: 'WE THE LEADERS – Kinathukadavu',
    alternateName: ['WE THE LEADERS', 'வீ த லீடர்ஸ் – கிணத்துக்கடவு'],
    url: SITE_URL,
    logo: `${SITE_URL}/logo.svg`,
  };

  const webPageSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${CANONICAL_URL}#webpage`,
    url: CANONICAL_URL,
    name: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    inLanguage: ['ta', 'en'],
    isPartOf: { '@id': `${SITE_URL}/#website` },
  };

  const personSchemas = profiles.map((p) => {
    const sameAs = [
      p.facebook_url,
      p.instagram_url,
      p.x_url,
      p.linkedin_url,
      p.youtube_url,
    ].filter(isValidHttpsUrl);

    return {
      '@context': 'https://schema.org',
      '@type': 'Person',
      '@id': `${CANONICAL_URL}#person-${p.id}`,
      name: p.full_name_en || p.full_name_ta,
      alternateName: p.full_name_ta,
      jobTitle: p.designation_en || p.designation_ta,
      worksFor: {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: 'WE THE LEADERS – Kinathukadavu',
        url: SITE_URL,
      },
      url: CANONICAL_URL,
      ...(isValidHttpsUrl(p.photo_url) ? { image: p.photo_url } : {}),
      ...(sameAs.length > 0 ? { sameAs } : {}),
    };
  });

  const seoHeadBlock = `
    <title>${escapeHtml(PAGE_TITLE)}</title>
    <meta name="description" content="${escapeHtml(PAGE_DESCRIPTION)}" />
    <link rel="canonical" href="${CANONICAL_URL}" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${escapeHtml(PAGE_TITLE)}" />
    <meta property="og:description" content="${escapeHtml(PAGE_DESCRIPTION)}" />
    <meta property="og:url" content="${CANONICAL_URL}" />
    <meta property="og:image" content="${DEFAULT_OG_IMAGE}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(PAGE_TITLE)}" />
    <meta name="twitter:description" content="${escapeHtml(PAGE_DESCRIPTION)}" />
    <meta name="twitter:image" content="${DEFAULT_OG_IMAGE}" />
    <script type="application/ld+json">${JSON.stringify([orgSchema, webPageSchema, ...personSchemas])}</script>
  `;

  let outputHtml = htmlShell
    .replace(/<title>[\s\S]*?<\/title>/i, '')
    .replace(/<link[^>]*rel=["']canonical["'][^>]*>/i, '');

  outputHtml = outputHtml.replace('</head>', `${seoHeadBlock}\n  </head>`);

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
  res.status(200).send(outputHtml);
}
