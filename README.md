# vishal jadhav — portfolio.txt (vite)

Text-only crimson portfolio, now on **Vite** (vanilla, no framework).

## Run

```bash
npm install
npm run dev
# open the http://localhost:5173 URL vite prints
```

Build / preview:

```bash
npm run build
npm run preview
```

Deploy the `dist/` folder to GitHub Pages / Netlify / Vercel.

## Content (one data file)

Almost everything lives in `src/data.js`: social links, /now block,
links page sections, projects, hack club links. Edit there.

## How to post (30 sec)

1. Create `public/posts/my-post.md`, write markdown (start with a `# Title`).
2. Add one entry to `public/posts.json`:
   ```json
   { "file": "my-post.md", "title": "My Post", "date": "2026-09-28", "tag": "notes", "blurb": "one line" }
   ```
3. Save + refresh. Home shows the latest 3 automatically.

Drafts live in `drafts/` (not deployed). To publish one, move it to
`public/posts/` and add the `posts.json` entry above.

## Structure

- `index.html` — single page; views (`#/`, `#/about`, `#/projects`, `#/blog`, `#/links`, `#/post?file=`) switch with no reloads via the hash router in `src/main.js`
- `src/main.js` — router + all view renderers (home, archive, post, projects, links)
- `src/lib.js` — shared (markdown, spotify polling, commit hash)
- hover cards run on `tippy.js` (positioning/animation engine) + custom per-platform CSS
- `src/style.css` — dark text-first theme, crimson accent
- `public/posts.json` + `public/posts/*.md` — blog source (empty until you write)
- `public/rss.xml` — feed

## Views

Currently paused (counter hidden). To bring it back, re-add the `#view-count`
element — the code no-ops while it's absent, so no phantom hits.
Real global counter via abacus (keyless, CORS-open).

## Spotify "last played"

Live via Last.fm (`LASTFM_USER` + `LASTFM_API_KEY` in `src/config.js`), re-checked
every 30s so the line flips between "listening to" and "last listened to" by
itself. Track links go to Spotify search (no Spotify key needed). Hovering the
track shows a now-playing card. Falls back to `MANUAL_TRACK` offline.

## Footer

Shows `* --o-- 120b056 — Back to top ↑`. Set `GITHUB_REPO: "yupskew/<repo>"` for the real latest hash.
