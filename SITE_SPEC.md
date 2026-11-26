# VISHY Portfolio — Master Build File
> Inspired by axeni.de, rebuilt for Vishal. This is the single source of truth.
> Stack decision: **Zola (like Axenide)** — `Zola 0.23.6` + custom theme `Vishyline` (Axetrine-style, from scratch, no stolen assets).

---

## 1. Who this is for (from https://vishaljadhav.me/)

- **Real name:** Vishal Jadhav
- **Alias (Axenide-style):** `Vishy` — use everywhere as brand. e.g. `Vishy` = Axenide, `Vishal Jadhav` = Adriano Tisera.
- **Tagline:** `Teenage Developer from Nagpur`
- **DOB:** 7 July 2011 → **15 y/o** as of Oct 2026. Live decimal age like Axenide (`age.js` with DOB `2011-07-07T00:00:00+05:30`).
- **Location line:** `nagpur, india · student · open to collabs`
- **Bio (keep, Axenide-ify tone):**
  > I'm **Vishal Jadhav**, known on the Internet as **Vishy**.
  > Teenage developer, future streamer, technologist.
  > I mess around with **JavaScript** and web stuff, run **Arch Linux** (and break it sometimes), and build random projects.
  > Right now I'm getting **Hack Club Nagpur** off the ground — a community for teenagers who want to build weird stuff together.
- **Links (exact):**
  - X: `https://x.com/yepskew`
  - GitHub: `https://github.com/avyuktjs`
  - Discord: `https://discord.com/users/1269984634771607616` (also invite if you make a server — Axenide has AxLab Discord card)
  - Email: `04vishal.com@gmail.com`
  - Hack Club Nagpur: `https://github.com/HackClubNagpur/`
  - RSS: `/rss.xml` + Atom
- **Stack (from your Stack section — reuse as cards):**
  - frontend: HTML, CSS, JS, TS, React, SvelteKit, Three.js
  - backend: Node, Express, Bun, REST, WS, JWT
  - data: PostgreSQL, MongoDB, Redis, Prisma
  - tools: Vite, Git, GitHub, npm, Vercel
  - learning: Rust, Docker
  - Icons via `cdn.jsdelivr.net/gh/devicons/devicon` (keep this pattern)
- **Sections you already have (map to Axenide):**
  - `vishy: projects → axeni: Projects`
  - `vishy: writings → axeni: Blog`
  - `vishy: guestbook → axeni: Nanolog` (keep guestbook concept, restyle as Nanolog microblog: 0/500 box + Delete/Publish + Load more)
  - `vishy: Contributions (GitHub activity) → axeni: github-grid`
  - `vishy: Stack → axeni: About fancy-list`
  - `vishy: last played — — — → axeni: Now Playing / Last Played card`

---

## 2. What axeni.de has (all pages crawled Oct 2026)

### Sitemap
```
 / (hero + #about + #indieweb + #online)
 /blog/ (3 posts, Filter by category/tag, count) → /blog/<slug>/
 /projects/ (3 posts) → /ambxst/ /ax-shell/ /michinori/
 /nanolog/ (microblog composer + feed, EN/ES toggle, external feeds nanolog.axeni.de)
 /categories/ /tags/<tag>/ (general, update, rant, dev, wip, gamedev, jam)
 /es/... (full Spanish mirror, auto-redirect if navigator.language startsWith es)
 /discord (redirect to Discord invite)
 search modal (elasticlunr + search_index.en.js)
 404, RSS /blog/rss.xml, Atom /blog/atom.xml
```

### Home breakdown (must replicate structure, with your content)
1. **Header `#site-header` (sticky, blurred):**
   - Left: sidebar toggles (`#expand-sidebar` checkbox + `mode-nav` / `mode-meta` radios, icons: sidebar, compass, info)
   - Center: title `Vishy`
   - Right pills: Search (magnifying-glass), Language (translate dropdown → Español), Theme-toggle (sun/moon/auto/globe 4-state)
   - `Skip to Main Content` a11y link
2. **Sidebar `#site-sidebar`:**
   - Header: avatar 36px + `Vishy / Back to Top` → `#top`
   - Nav: `Vishy (house icon, aria-current)`, `Personal (details open)` → Blog (newspaper), Nanolog (chat-centered-text), Projects (cube)
   - Meta: `Contents` card → About / IndieWeb / Online anchors
3. **Hero `.snap-section.hero-wrapper` (100vh center):**
   - Left `.hero-content`: `h1.retro-word data-text="Vishy"` (Bytesized 5rem, transparent + ::before black outline shadows + ::after red boil clip:text, hover scale 1.1, SVG `retro-wave` filter with 64-step JS sine wave, `prefers-reduced-motion` off), bio paragraph with `<mark>` highlights
   - Right `.retro-avatar-container --avatar-rotation:6deg`: polaroid frame `--avatar-size:180px --avatar-border-color:#D10028` (change to YOUR accent — see §3), img `avatar.avif` (you supply `avatar.png`), tilt ±30deg + glare on pointermove, status `[ STATUS: OVERCLOCKED ]` → yours: `[ STATUS: BUILDING ]` / `[ STATUS: LIVE ]`
   - Bottom `.scroll-indicator`: axie creature SVG + `Pssst… There's more.` handwritten (Pangolin) + animated curved arrow (`arrow-note` → absolute SVG `#arrow-layer`, boil filter `feTurbulence+feDisplacementMap`, 4 frames @120ms, Firefox variants)
4. **About `#about` `.masonry (columns auto 16rem, gap .5rem)`:**
   - Card Intro: banner `space.webp` 128px cover + `⚡ I am a polymath` → yours: `⚡ Teenage dev + future streamer` + Nagpur line + live age + birth story (7 July 2011, Nagpur monsoon) + Hyperfixations fancy-list (JS, Arch, Anime, Streaming, Pixel Art, Hack Club) + instrument/piano iframe → yours: **stream-deck / soundboard embed** or keep piano if you play
   - Card Code: tile game iframe (`/tile/`) + `👾 I study...` → yours: `👾 I build for the web` + GitHub grid (your `avyuktjs` contributions, 7×N green levels, Less/More legend) + tinkering paragraph + `Procrastination Kit` Steam grid → yours: `Stream Kit`: games you play on stream (capsule art from SteamGridDB/Steam)
   - Card Stack: reuse your Stack groups as `fancy-list` with devicon imgs
   - Card Hack Club Nagpur: like AxLab Discord card (server icon + member count + join)
5. **IndieWeb `#indieweb`:**
   - Paragraph (cozy retro web manifesto) — rewrite in your voice
   - `Badges 88x31` marquee (`badges-marquee flex infinite var(--duration)`, hover pause+blur, `.pixels` rendering): make YOUR `vishy.gif` 88×31 + collect: linux, archlinux, neovim, python→js, ffmpeg, firefox, ublock, minecraft, dark-mode, mobilefriendly, discord, hackclub, etc. **Do not hotlink his `/badges/` — recreate/download with license or make your own.**
6. **Online `#online`:**
   - Now Playing card (home/image-loading.svg + media-optical.svg, Now/Last Played, track link) — wire to your Last.fm/Spotify like your current `last played` JS
   - Socials (YouTube/Twitch/X/Instagram/Reddit/Bluesky) → yours: X, GitHub, Discord, YouTube/Twitch (future streamer placeholders)
   - Code: GitHub avyuktjs
   - Contacts: local time `Asia/Kolkata` + Online/Offline dot + Discord + Email
   - Footer: Sans easter egg (`/home/sans.webp` + `sans.js` jumpscare) → yours: pick mascot (e.g. Dino from dino.icu?) + `© 2026 Vishy / Powered by Zola + Vishyline / OCTOBER 14 2026 UTC live clock`
7. **Blog/Projects listing:** `h1 + Filter by category/tag links + N posts + cards (title, date DD Mon YYYY, tags, cover processed_images/*.webp)` — seed with 3 writings + 3 projects from your GitHub (pull later).
8. **Nanolog/Guestbook:** composer `0/500 + Delete/Publish`, `English Español + Translate`, `Load more`, feed from your existing guestbook backend (keep Google login) but restyle to Axenide cards.

---

## 3. Design tokens (copy the system, change the paint)

```css
/* Light */
--fg-color:#29242a; --fg-contrast:#fcfcfa;
--accent-color: hsl(var(--accent-light-h), var(--accent-light-s), var(--accent-light-l));
/* Axenide uses h:0 s:0% l:50% + border #D10028. YOURS: */
--accent-light-h: 265; --accent-light-s: 85%; --accent-light-l: 55%; /* electric violet — same energy, not same */
--avatar-border-color: #7C3AED;
--mono:#e5e8ea; --mono-light:#29242a;
--semantic-red:#db4740; --semantic-green:#a1a740; --semantic-yellow:#df9238;
--semantic-blue:#619a96; --semantic-cyan:#79a976; --semantic-purple:#c27491;
/* surfaces */
--bg-color: color-mix(desaturate lighten accent 80%);
--glass-bg / --surface-* / --border-* oklch alpha / --aero-* + backdrop blur .75rem saturate(180%);
--color-opacity-1:.1; --color-opacity-2:.2; --fg-muted:.5/.6; --dim:.8;
--transition:.2/.4/.8s + cubic-bezier .35s;
/* Dark [data-theme=dark]: fg #fcfcfa, brighter semantics (red 345/100%/69% etc.) */
/* Frutiger [data-theme=frutiger]: bg #85b5f5 accent #95bc24 surface #f2faff + asadal_stock_66.avif cover fixed */
```

- **Fonts:** `Roboto Condensed, Geist, sans-serif` body (.625–3rem, 100–900), `ui-monospace/Geist Mono` code, `Bytesized` hero 5rem, `Pangolin` handwritten notes. Load via Google Fonts + preconnect.
- **Icons:** inline Phosphor SVG via `i.icon { --icon: url('data:image/svg+xml,...') }` — house, newspaper-clipping, chat-centered-text, cube, compass, info, magnifying-glass, translate, sun/moon/circle-half-tilt/globe-hemisphere-west, link.
- **Layout:** header sticky flex + blur ::before + surface ::after; sidebar checkbox-driven overlay on mobile; `#main-content scroll-margin:6.5rem`; `.snap-section min-height:100vh (calc-3.75rem desktop)` flex-center; `.hero-container flex center gap:3.5rem wrap max:1200px`; `.masonry columns`.
- **Breakpoints:** 960/944/850/768/720/600/480px → hero `column-reverse center`, sidebar overlay, snap `4rem 1rem`. `prefers-reduced-motion` disables marquee/bubbles/wave.
- **JS modules to port:** `closable.js, deanchor.js, marquee.js, elasticlunr+search.js, audio-button.js, age.js (DOB→decimal), github-stats, sans.js (mascot), frutiger.js+bubbles.js, theme-toggle (localStorage auto/light/dark/frutiger + anti-flash inline head script), es-redirect, arrow-note loop, avatar tilt, scroll-indicator hover.`

---

## 4. Zola scaffold to create next

```
config.toml (base_url, title Vishy, theme vishyline, languages en/es, feeds, taxonomies categories/tags)
content/_index.md (hero bio, status)
content/blog/_index.md + 3× .md (date, tags, cover)
content/projects/_index.md + 3× .md
content/nanolog/_index.md
templates/base.html (head meta OG/Twitter/JSON-LD Person Vishal, theme anti-flash, header/sidebar/footer)
templates/index.html (hero + masonry + indieweb + online)
templates/blog.html + page.html + projects.html + nanolog.html
static/style.css (Axetrine system rebuilt) + static/custom.css (your violet tokens)
static/js/*.js (list in §3) + static/images/avatar.png (YOU supply) + static/badges/vishy.gif (make 88×31)
static/site.webmanifest + favicon.svg/ico/png
```

- **SEO:** keep your current `<meta>`, canonical, OG `icon-512.png`, `twitter:@yepskew`, `schema.org Person` — merge into Zola head.
- **Do NOT copy:** `/images/avatar.avif`, `/images/space.webp`, `/badges/*`, `retro-boil.svg`, `asadal_stock_66.avif`, `sans.webp`. Replace with yours or CC0.
- **Verify:** `zola serve` → check hero wave, age ticks, theme 4-states, search, marquee, mobile 480px, `zola build` clean.

---

## 5. Immediate TODO (owner)

1. Drop `avatar.png` (square ≥512px) into `static/images/`
2. Confirm accent: violet `#7C3AED` or keep red `#D10028`?
3. Give 3 project repo URLs + 1 first blog title
4. Twitch/YouTube handles (even if placeholder `coming soon`)
5. Say `go` → I scaffold Zola + theme + home hero in next slice.
