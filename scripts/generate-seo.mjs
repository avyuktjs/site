// Post-build SEO pass: sitemap.xml, robots.txt, per-route prerendered HTML,
// 404.html, and rss.xml — all derived from the same route + posts data.
// Run automatically via `npm run build` (see package.json).
//
// Reads:  dist/index.html (built), public/posts.json
// Writes: dist/sitemap.xml, dist/robots.txt, dist/<route>/index.html,
//         dist/404.html, dist/rss.xml
//
// SITE_URL resolution (must match src/site.js):
//   VITE_SITE_URL env var, else https://vishaljadhav.me

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const SITE_URL = (process.env.VITE_SITE_URL || 'https://vishaljadhav.me').replace(/\/+$/, '');
const SITE_NAME = 'Vishal Jadhav';
const OG_IMAGE = `${SITE_URL}/icon-512.png`;

function loadPosts() {
  try {
    const raw = readFileSync(join(root, 'public', 'posts.json'), 'utf8');
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return list
      .filter((p) => p && p.file && p.title)
      .slice()
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  } catch {
    return [];
  }
}

const escXml = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
const escAttr = (s) => escXml(s).replace(/'/g, '&#39;');
const isoDate = (d) => {
  const m = String(d || '').match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : null;
};
const slugOf = (file) => String(file).replace(/\.md$/i, '').toLowerCase();

const posts = loadPosts();

const staticRoutes = [
  {
    path: '/',
    title: 'Vishal Jadhav — Teenage Developer from Nagpur',
    desc: 'Vishal Jadhav — teenage developer from Nagpur, India. I build with JavaScript, run Arch Linux, and run Hack Club Nagpur for teenagers who make things.',
    type: 'website',
  },
  {
    path: '/projects',
    title: 'Projects — Vishal Jadhav',
    desc: 'Things built by Vishal Jadhav: JavaScript projects and Hack Club Nagpur.',
    type: 'website',
  },
  {
    path: '/writings',
    title: 'Writings — Vishal Jadhav',
    desc: 'Notes and short essays by Vishal Jadhav.',
    type: 'website',
  },
  {
    path: '/guestbook',
    title: 'Guestbook — Vishal Jadhav',
    desc: 'Leave a note in the guestbook of Vishal Jadhav.',
    type: 'website',
  },
];

const postRoutes = posts.map((p) => {
  const slug = slugOf(p.file);
  return {
    path: `/writings/${slug}`,
    title: `${p.title} — Vishal Jadhav`,
    desc: p.blurb || p.description || `A note by Vishal Jadhav${p.date ? ` from ${p.date}` : ''}: ${p.title}.`,
    type: 'article',
    date: isoDate(p.date),
    updated: isoDate(p.updated),
    post: p,
  };
});

const routes = [...staticRoutes, ...postRoutes];

// ── sitemap.xml (no fake changefreq/priority; lastmod only when trustworthy) ──
{
  const urls = routes
    .map((r) => {
      const lastmod = r.updated || r.date || null;
      return (
        `  <url>\n    <loc>${escXml(`${SITE_URL}${r.path}`)}</loc>` +
        (lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : '') +
        `\n  </url>`
      );
    })
    .join('\n');
  writeFileSync(
    join(dist, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
  );
}

// ── robots.txt (never blocks CSS/JS/images; points at the sitemap) ──
{
  writeFileSync(
    join(dist, 'robots.txt'),
    `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`,
  );
}

// ── Per-route prerendered HTML ──
// Crawlers without JS get correct title/meta/canonical/OG + article schema
// for every route. The SPA hydrates on top; visuals are untouched.
function renderRouteHtml(base, r, { noindex = false } = {}) {
  let html = base;
  const canonical = `${SITE_URL}${r.path}`;
  const setTitle = (t) => {
    html = html.replace(/<title>.*?<\/title>/s, `<title>${escAttr(t)}</title>`);
  };
  const setMeta = (attr, key, value) => {
    const re = new RegExp(`<meta\\s+${attr}="${key}"[^>]*>`);
    const tag = `<meta ${attr}="${key}" content="${escAttr(value)}" />`;
    html = html.includes(`${attr}="${key}"`) ? html.replace(re, tag) : html.replace('</head>', `  ${tag}\n</head>`);
  };
  setTitle(r.title);
  setMeta('name', 'description', r.desc);
  setMeta('name', 'robots', noindex ? 'noindex, follow' : 'index, follow');
  if (html.includes('rel="canonical"')) {
    html = html.replace(/<link\s+rel="canonical"[^>]*>/, `<link rel="canonical" href="${escAttr(canonical)}" />`);
  } else {
    html = html.replace('</head>', `  <link rel="canonical" href="${escAttr(canonical)}" />\n</head>`);
  }
  setMeta('property', 'og:title', r.title);
  setMeta('property', 'og:description', r.desc);
  setMeta('property', 'og:url', canonical);
  setMeta('property', 'og:type', r.type || 'website');
  setMeta('property', 'og:image', OG_IMAGE);
  setMeta('name', 'twitter:title', r.title);
  setMeta('name', 'twitter:description', r.desc);
  setMeta('name', 'twitter:image', OG_IMAGE);
  if (r.post) {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: r.post.title,
      description: r.desc,
      url: canonical,
      mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
      author: { '@type': 'Person', name: SITE_NAME, url: SITE_URL },
      publisher: { '@type': 'Person', name: SITE_NAME, url: SITE_URL },
    };
    if (r.date) schema.datePublished = r.date;
    if (r.updated) schema.dateModified = r.updated;
    html = html.replace(
      '</head>',
      `  <script type="application/ld+json">${JSON.stringify(schema)}<\/script>\n</head>`,
    );
    // No-JS crawlers still see the real headline + date (SPA replaces on load).
    html = html.replace(
      /<h1 id="post-title"[^>]*>.*?<\/h1>/s,
      `<h1 id="post-title" class="post-full-title">${escXml(r.post.title)}</h1>`,
    );
    html = html.replace(
      /<p id="post-meta"[^>]*>.*?<\/p>/s,
      `<p id="post-meta" class="post-meta">${escXml(r.date || '')}</p>`,
    );
  }
  return html;
}

const baseHtml = readFileSync(join(dist, 'index.html'), 'utf8').replace(
  /%VITE_[A-Z0-9_]+%/g,
  '',
);
const home = staticRoutes[0];
writeFileSync(join(dist, 'index.html'), renderRouteHtml(baseHtml, home));
for (const r of [...staticRoutes.slice(1), ...postRoutes]) {
  const dir = join(dist, ...r.path.split('/').filter(Boolean));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), renderRouteHtml(baseHtml, r));
}

// ── 404.html: same shell (so the SPA can render its 404 view), but flagged
// noindex so error pages never get indexed. Hosts like GitHub Pages /
// Netlify / Vercel serve this file with a real 404 status. ──
{
  const notFound = {
    path: '/404',
    title: 'Page not found — Vishal Jadhav',
    desc: 'This page does not exist.',
    type: 'website',
  };
  let html = renderRouteHtml(baseHtml, notFound, { noindex: true });
  // 404 must never claim to be the canonical version of anything.
  html = html.replace(/<link\s+rel="canonical"[^>]*>\n?/, '');
  writeFileSync(join(dist, '404.html'), html);
}

// ── rss.xml regenerated from the same posts data ──
{
  const items = posts
    .map((p) => {
      const slug = slugOf(p.file);
      const url = `${SITE_URL}/writings/${slug}`;
      const pub = isoDate(p.date);
      let pubTag = '';
      if (pub) {
        const d = new Date(`${pub}T00:00:00Z`);
        if (!Number.isNaN(d.getTime())) pubTag = `\n<pubDate>${d.toUTCString()}</pubDate>`;
      }
      return (
        `<item>\n<title>${escXml(p.title)}</title>\n<link>${escXml(url)}</link>` +
        `\n<guid>${escXml(url)}</guid>` +
        (p.blurb || p.description ? `\n<description>${escXml(p.blurb || p.description)}</description>` : '') +
        pubTag +
        `\n</item>`
      );
    })
    .join('\n');
  writeFileSync(
    join(dist, 'rss.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n<channel>\n<title>${escXml(`${SITE_NAME} — blog`)}</title>\n<link>${escXml(`${SITE_URL}/`)}</link>\n<description>${escXml(`Short notes by ${SITE_NAME}.`)}</description>\n${items}\n</channel>\n</rss>\n`,
  );
}

const has404 = existsSync(join(dist, '404.html'));
console.log(
  `[seo] SITE_URL=${SITE_URL} routes=${routes.length} posts=${posts.length} 404=${has404 ? 'ok' : 'missing'}`,
);
