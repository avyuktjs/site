// ── Reusable SEO helper (no copy-pasted meta tags) ─────────────────────────
// Usage: setSEO({ title, description, path, image, type, publishedTime,
//                  updatedTime, noindex })
//
// - `path` is the canonical pathname (e.g. "/projects", "/writings/my-post").
// - Everything else falls back to src/site.js defaults.
// - Injects/updates <title>, meta, canonical, OG, Twitter, and one JSON-LD
//   <script> block (id="seo-jsonld"). Pages can pass `schema` to override it,
//   or `schema: null` + `keepSchema: true` to leave the static head schema.

import {
  SITE_URL,
  SITE_NAME,
  SITE_DESCRIPTION,
  SITE_OG_IMAGE,
  SITE_TWITTER_HANDLE,
  absoluteUrl,
  canonicalPath,
} from './site.js';

function upsertMeta(attr, key, content) {
  if (content == null || content === '') return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', String(content));
}

function upsertLink(rel, href) {
  if (!href) return;
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function setSEO({
  title,
  description,
  path = '/',
  image,
  type = 'website',
  publishedTime,
  updatedTime,
  author,
  noindex = false,
  schema,
} = {}) {
  const canonPath = canonicalPath(path);
  const canonical = absoluteUrl(canonPath);
  const finalTitle = title || `${SITE_NAME} — Teenage Developer`;
  const finalDesc = description || SITE_DESCRIPTION;
  const finalImage = image
    ? /^https?:\/\//i.test(image)
      ? image
      : absoluteUrl(image.startsWith('/') ? image : `/${image}`)
    : SITE_OG_IMAGE;

  document.title = finalTitle;
  upsertMeta('name', 'description', finalDesc);
  upsertMeta('name', 'robots', noindex ? 'noindex, follow' : 'index, follow');
  upsertLink('canonical', canonical);

  // Open Graph (absolute URLs only)
  upsertMeta('property', 'og:title', finalTitle);
  upsertMeta('property', 'og:description', finalDesc);
  upsertMeta('property', 'og:url', canonical);
  upsertMeta('property', 'og:type', type);
  upsertMeta('property', 'og:image', finalImage);
  upsertMeta('property', 'og:site_name', SITE_NAME);

  // Twitter / X
  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', finalTitle);
  upsertMeta('name', 'twitter:description', finalDesc);
  upsertMeta('name', 'twitter:image', finalImage);
  if (SITE_TWITTER_HANDLE) {
    upsertMeta('name', 'twitter:site', SITE_TWITTER_HANDLE);
    upsertMeta('name', 'twitter:creator', SITE_TWITTER_HANDLE);
  }

  // Structured data: replace the dynamic slot only (static Person
  // schema in index.html stays unless a page overrides it).
  const slot = document.getElementById('seo-jsonld');
  if (schema === undefined) {
    if (slot) slot.remove(); // default pages: no extra schema
  } else if (schema === null) {
    // keep whatever is already there
  } else if (slot) {
    slot.textContent = JSON.stringify(schema);
  } else {
    const s = document.createElement('script');
    s.type = 'application/ld+json';
    s.id = 'seo-jsonld';
    s.textContent = JSON.stringify(schema);
    document.head.appendChild(s);
  }

  void SITE_URL;
  void publishedTime;
  void updatedTime;
  void author;
}

/** Article/BlogPosting schema for a writings post (real data only). */
export function articleSchema({ title, description, path, date, updated, image }) {
  const url = absoluteUrl(canonicalPath(path));
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: title,
    description: description || undefined,
    url,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    author: { '@type': 'Person', name: SITE_NAME, url: SITE_URL },
    publisher: { '@type': 'Person', name: SITE_NAME, url: SITE_URL },
  };
  if (date) schema.datePublished = date;
  if (updated) schema.dateModified = updated;
  if (image) {
    schema.image = [/^https?:\/\//i.test(image) ? image : absoluteUrl(image)];
  }
  return schema;
}
