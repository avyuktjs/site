// ── Central production identity ─────────────────────────────────────────────
// Single source of truth for the production URL. Used for canonical URLs,
// sitemap, robots.txt, Open Graph, and structured data.
//
// The real production domain lives in ONE place:
//   1. `VITE_SITE_URL` env var (recommended — no code change needed), or
//   2. the fallback below.
//
// Current fallback: https://vishaljadhav.me — the canonical production domain.
// (The site also answers on https://vishy.dino.icu, but canonical URLs
// point here so search engines index one copy.)

const fromEnv =
  (typeof import.meta !== 'undefined' &&
    import.meta.env &&
    import.meta.env.VITE_SITE_URL) ||
  '';

export const SITE_URL = String(fromEnv || 'https://vishaljadhav.me').replace(/\/+$/, '');

export const SITE_NAME = 'Vishal Jadhav';
export const SITE_TITLE_SUFFIX = '— Vishal Jadhav';
export const SITE_DESCRIPTION =
  'Vishal Jadhav — teenage developer from Nagpur, India. JavaScript, Linux, and building Hack Club Nagpur.';
export const SITE_LOCALE = 'en_IN';
export const SITE_AUTHOR = 'Vishal Jadhav';

// Absolute production URL for the default share image (real file in public/).
export const SITE_OG_IMAGE = `${SITE_URL}/icon-512.png`;

// Only links genuinely present on the site. Don't add fake profiles.
export const SITE_SOCIALS = [
  'https://github.com/yupskew',
  'https://x.com/yepskew',
  'https://github.com/HackClubNagpur/',
];

// Real X handle found on the site itself (bio section). Used for
// twitter:site / twitter:creator. Empty string = omit the tags.
export const SITE_TWITTER_HANDLE = '@yepskew';

/** Join SITE_URL + path safely (path should start with `/`). */
export function absoluteUrl(path = '/') {
  if (/^https?:\/\//i.test(path)) return path;
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${p === '/' ? '/' : p}`;
}

/** Canonical form: no trailing slash except root, lowercase path. */
export function canonicalPath(path = '/') {
  let p = String(path || '/');
  p = p.split('?')[0].split('#')[0] || '/';
  if (!p.startsWith('/')) p = `/${p}`;
  if (p.length > 1) p = p.replace(/\/+$/, '');
  return p.toLowerCase();
}
