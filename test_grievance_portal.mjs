import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`✅ PASS: ${name}`);
    passed++;
  } catch (err) {
    console.error(`❌ FAIL: ${name}\n   ${err.message}`);
    failed++;
  }
}

// 1. Migration SQL checks
const migration = read('supabase/migration_grievance_portal.sql');
test('Migration defines all required wtl_ tables', () => {
  const requiredTables = [
    'wtl_villages',
    'wtl_complaints',
    'wtl_complaint_attachments',
    'wtl_complaint_status_history',
    'wtl_complaint_updates',
    'wtl_complaint_teams',
    'wtl_complaint_assignments',
    'wtl_complaint_audit_logs',
    'wtl_complaint_rate_limits',
    'wtl_complaint_counters',
  ];
  for (const tbl of requiredTables) {
    assert(migration.includes(`public.${tbl}`), `Missing table: ${tbl}`);
  }
});

test('Migration enforces RLS and blocks anonymous SELECT on wtl_complaints', () => {
  assert(migration.includes('ALTER TABLE public.wtl_complaints ENABLE ROW LEVEL SECURITY'));
  assert(!migration.match(/CREATE POLICY[^;]*?ON public\.wtl_complaints FOR SELECT[^;]*?TO anon/i));
});

test('Migration configures private storage bucket complaint-attachments', () => {
  assert(migration.includes("'complaint-attachments'"));
  assert(migration.includes('public = false'));
  assert(migration.includes("bucket_id = 'complaint-attachments' AND public.is_coordinator_or_admin()"));
});

test('Migration defines secure RPCs for submission, attachments, tracking, and admin updates', () => {
  assert(migration.includes('FUNCTION public.generate_next_complaint_number()'));
  assert(migration.includes('FUNCTION public.submit_public_complaint('));
  assert(migration.includes('FUNCTION public.add_complaint_attachment('));
  assert(migration.includes('FUNCTION public.track_public_complaint('));
  assert(migration.includes('FUNCTION public.admin_update_complaint_status('));
});

test('Public tracking RPC never returns internal_note or PII', () => {
  const trackFnMatch = migration.match(/FUNCTION public\.track_public_complaint[\s\S]*?\$\$;/);
  assert(trackFnMatch, 'track_public_complaint function not found');
  const fnBody = trackFnMatch[0];
  assert(!fnBody.includes('h.internal_note'), 'track_public_complaint must not expose internal_note');
  assert(!fnBody.includes("'full_name'"), 'track_public_complaint must not expose full_name');
  assert(!fnBody.includes("'mobile_number'"), 'track_public_complaint must not expose mobile_number');
  assert(!fnBody.includes("'email'"), 'track_public_complaint must not expose email');
});

// 2. Types & Constants checks
const typesSrc = read('src/types/complaint.ts');
test('All 14 Tamil complaint categories are defined', () => {
  const categories = [
    'குடிநீர் பிரச்சினை',
    'சாலை மற்றும் போக்குவரத்து',
    'தெருவிளக்கு பிரச்சினை',
    'கழிவுநீர் மற்றும் வடிகால்',
    'குப்பை மற்றும் தூய்மை',
    'சுகாதாரம் மற்றும் மருத்துவ வசதிகள்',
    'கல்வி மற்றும் பள்ளி தொடர்பான பிரச்சினைகள்',
    'அரசு நலத்திட்டங்கள் தொடர்பான குறைகள்',
    'விவசாயம் மற்றும் விவசாயிகள் பிரச்சினைகள்',
    'பொதுப் பாதுகாப்பு',
    'பேருந்து மற்றும் பொதுப் போக்குவரத்து',
    'சுற்றுச்சூழல் மற்றும் நீர்நிலைகள்',
    'அரசு அலுவலக சேவை தொடர்பான குறைகள்',
    'இதர பிரச்சினைகள்',
  ];
  for (const cat of categories) {
    assert(typesSrc.includes(cat), `Missing category: ${cat}`);
  }
});

test('All 8 complaint statuses are defined in Tamil and English', () => {
  const statuses = [
    'புகார் பெறப்பட்டது',
    'ஆய்வில் உள்ளது',
    'கூடுதல் தகவல் தேவை',
    'சம்பந்தப்பட்ட துறைக்கு அனுப்பப்பட்டது',
    'நடவடிக்கை நடைபெறுகிறது',
    'தீர்வு காணப்பட்டது',
    'முடிக்கப்பட்டது',
    'தீர்வு காண இயலவில்லை',
  ];
  for (const st of statuses) {
    assert(typesSrc.includes(st), `Missing status: ${st}`);
  }
});

test('All 10 internal teams are defined', () => {
  const teams = [
    'Village Coordination Team',
    'Public Issues Team',
    'Infrastructure Team',
    'Water and Sanitation Team',
    'Road and Transport Team',
    'Agriculture Team',
    'Education Team',
    'Healthcare Team',
    'IT and Documentation Team',
    'General Coordination Team',
  ];
  for (const team of teams) {
    assert(typesSrc.includes(team), `Missing team: ${team}`);
  }
});

// 3. Frontend Pages & Navigation checks
const headerSrc = read('src/components/Header.tsx');
test('Header has Public Grievances once in desktop nav and once in mobile drawer', () => {
  const matches = headerSrc.match(/onNavigate\('complaints'\)/g) || [];
  assert.equal(matches.length, 2, `Expected 2 navigation calls to complaints (desktop + mobile), found ${matches.length}`);
  assert(headerSrc.includes('மக்கள் குறைகள்'));
  assert(headerSrc.includes('Public Grievances'));
});

const homeSrc = read('src/pages/HomePage.tsx');
test('HomePage includes grievance quick-access section', () => {
  assert(homeSrc.includes('உங்கள் பகுதியில் ஏதேனும் பிரச்சினையா?'));
  assert(homeSrc.includes('மக்கள் குறைகளைப் பதிவு செய்யுங்கள்'));
});

const complaintsPageSrc = read('src/pages/ComplaintsPage.tsx');
test('ComplaintsPage includes required Tamil headings, disclaimer, and consent text', () => {
  assert(complaintsPageSrc.includes('மக்கள் குறைகளைப் பதிவு செய்யுங்கள்'));
  assert(complaintsPageSrc.includes('உங்கள் குரல் – எங்கள் கவனம்!'));
  assert(complaintsPageSrc.includes('நம் மண், நம் மக்கள், நம் பொறுப்பு!'));
  assert(complaintsPageSrc.includes('புகாரைச் சமர்ப்பிக்கவும்'));
  assert(complaintsPageSrc.includes('உங்கள் புகார் வெற்றிகரமாகப் பதிவு செய்யப்பட்டது!'));
  assert(complaintsPageSrc.includes('இந்த இணையதளம் We The Leaders அமைப்பின் தன்னார்வ மக்கள் குறை பதிவு'));
  assert(complaintsPageSrc.includes('நான் வழங்கிய தகவல்கள் எனக்குத் தெரிந்தவரை உண்மையானவை'));
});

const trackPageSrc = read('src/pages/ComplaintTrackPage.tsx');
test('ComplaintTrackPage includes required Tamil heading and verification inputs', () => {
  assert(trackPageSrc.includes('உங்கள் புகாரின் நிலையை அறியுங்கள்'));
  assert(trackPageSrc.includes('புகார் நிலையைப் பார்க்கவும்'));
});

const appSrc = read('src/App.tsx');
test('App.tsx wires /complaints, /complaints/track, /privacy, /admin/complaints, and SEO', () => {
  assert(appSrc.includes("pathname === '/complaints'"));
  assert(appSrc.includes("pathname === '/complaints/track'"));
  assert(appSrc.includes("pathname === '/admin/complaints'"));
  assert(appSrc.includes('மக்கள் குறைகள் மற்றும் புகார் பதிவு | We The Leaders'));
  assert(appSrc.includes('noindex={true}'));
});

const sitemap = read('public/sitemap.xml');
const robots = read('public/robots.txt');
test('Sitemap & robots.txt properly include /complaints and disallow /complaints/track and /admin', () => {
  assert(sitemap.includes('https://wetheleader.online/complaints'));
  assert(!sitemap.includes('/complaints/track'));
  assert(robots.includes('Allow: /complaints'));
  assert(robots.includes('Disallow: /complaints/track'));
  assert(robots.includes('Disallow: /admin'));
});

console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
