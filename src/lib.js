import { SITE_CONFIG as cfg } from './config.js'

export const BASE = import.meta.env.BASE_URL
export const $ = (s) => document.querySelector(s)

export function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

export function md(src) {
  src = esc(src)
  src = src.replace(/```(\w*)\n([\s\S]*?)```/g, (m, l, c) => `<pre><code>${c.replace(/^\n+|\n+$/g, '')}</code></pre>`)
  src = src.replace(/^&gt; (.*)$/gm, '<blockquote>$1</blockquote>')
  src = src.replace(/^###### (.*)$/gm, '<h6>$1</h6>').replace(/^##### (.*)$/gm, '<h5>$1</h5>')
    .replace(/^#### (.*)$/gm, '<h4>$1</h4>').replace(/^### (.*)$/gm, '<h3>$1</h3>')
    .replace(/^## (.*)$/gm, '<h2>$1</h2>').replace(/^# (.*)$/gm, '<h1>$1</h1>')
  src = src.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  src = src.replace(/(^|\W)\*(.+?)\*(?=\W|$)/g, '$1<em>$2</em>')
  src = src.replace(/`([^`]+)`/g, '<code>$1</code>')
  src = src.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
  // unordered + ordered lists, kept separate so <ol> doesn't become <ul>
  src = src.replace(/^(?:- |\* )(.*)$/gm, '<li class="ul-li">$1</li>')
  src = src.replace(/(<li class="ul-li">.*<\/li>\n?)+/g, (m) => `<ul>${m.replace(/ class="ul-li"/g, '')}</ul>`)
  src = src.replace(/^\d+\. (.*)$/gm, '<li class="ol-li">$1</li>')
  src = src.replace(/(<li class="ol-li">.*<\/li>\n?)+/g, (m) => `<ol>${m.replace(/ class="ol-li"/g, '')}</ol>`)
  src = src.split(/\n{2,}/).map((b) => {
    b = b.trim(); if (!b) return ''
    if (/^\s*<(h\d|ul|ol|pre|blockquote)/.test(b)) return b
    return `<p>${b.replace(/\n/g, '<br/>')}</p>`
  }).join('\n')
  return src
}

export function stripFrontMatter(src) {
  if (src.startsWith('---')) {
    const end = src.indexOf('\n---', 3)
    if (end !== -1) return src.slice(end + 4).trim()
  }
  return src
}

export async function fetchPosts() {
  const r = await fetch(`${BASE}posts.json`)
  if (!r.ok) throw new Error(`posts.json ${r.status}`)
  const list = await r.json()
  if (!Array.isArray(list)) throw new Error('posts.json bad shape')
  return list.slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''))
}

const POLL_MS = 5000 // spotify endpoint when configured, else last.fm

export async function track() {
  const tEl = $('#track-title'), aEl = $('#track-artist'), lEl = $('#track-link')
  const labelEl = $('#listen-label')
  if (!tEl || !aEl || !lEl) return
  const manual = cfg.MANUAL_TRACK || { title: '—', artist: '—', url: '#' }
  // keyless spotify link: search sorts it out, one click to play
  const spotifyUrl = (t, a) => `https://open.spotify.com/search/${encodeURIComponent(`${a} ${t}`.trim())}`
  const set = ({ title, artist, url, live }) => {
    tEl.textContent = title || '—'
    aEl.textContent = artist || '—'
    try { lEl.href = url || '#'; } catch { /* ignore */ }
    if (labelEl) labelEl.textContent = live ? 'listening to' : 'last played'
    const np = document.querySelector('.np-line')
    if (np) np.dataset.live = live ? '1' : ''
  }
  async function load() {
    if (document.hidden) return
    if (!cfg.LASTFM_USER || !cfg.LASTFM_API_KEY) {
      set({ title: manual.title, artist: manual.artist, url: manual.url, live: false })
      return
    }
    try {
      const c = new AbortController()
      const to = setTimeout(() => c.abort(), 8000)
      const u = `https://ws.audioscrobbler.com/2.0/?method=user.getrecenttracks&user=${encodeURIComponent(cfg.LASTFM_USER)}&api_key=${encodeURIComponent(cfg.LASTFM_API_KEY)}&format=json&limit=1`
      const r = await fetch(u, { signal: c.signal })
      clearTimeout(to)
      if (!r.ok) throw new Error('lastfm down')
      const j = await r.json()
      const t = j?.recenttracks?.track?.[0]
      if (!t || !t.name) {
        set({ title: manual.title, artist: manual.artist, url: manual.url, live: false })
        return
      }
      const title = t.name, artist = t.artist?.['#text'] || t.artist?.name || ''
      set({ title, artist, url: spotifyUrl(title, artist), live: !!t?.['@attr']?.nowplaying })
    } catch {
      set({ title: manual.title, artist: manual.artist, url: manual.url, live: false })
    }
  }
  let useSpotify = true
  async function loadLive() {
    if (!useSpotify) return false
    try {
      const c = new AbortController()
      const to = setTimeout(() => c.abort(), 5000)
      const r = await fetch('/api/now-playing', { signal: c.signal })
      clearTimeout(to)
      if (r.status === 204) { useSpotify = false; return false } // not configured → last.fm
      if (!r.ok) return false
      const j = await r.json()
      if (j?.live && j.title) {
        set({ title: j.title, artist: j.artist, url: j.url || spotifyUrl(j.title, j.artist), live: true })
        return true
      }
      return false // idle — fall through to last played
    } catch { return false }
  }
  async function refresh() {
    if (document.hidden) return
    const live = await loadLive()
    if (!live) await load()
  }
  await refresh()
  setInterval(refresh, POLL_MS)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh() })
  window.addEventListener('focus', () => { refresh() })
}

export async function commit() {
  const el = $('#commit-hash'), msg = $('#commit-msg')
  if (!el) return
  el.textContent = cfg.FALLBACK_HASH || '120b056'
  if (!cfg.GITHUB_REPO) return
  try {
    const c = new AbortController()
    const to = setTimeout(() => c.abort(), 8000)
    const r = await fetch(`https://api.github.com/repos/${cfg.GITHUB_REPO}/commits?per_page=1`, { signal: c.signal })
    clearTimeout(to)
    if (!r.ok) return
    const j = await r.json()
    if (Array.isArray(j) && j?.[0]?.sha) {
      el.textContent = j[0].sha.slice(0, 7)
      if (j[0].html_url && el instanceof HTMLAnchorElement) el.href = j[0].html_url
      if (msg) msg.textContent = '· ' + (j[0].commit?.message || '').split('\n')[0].slice(0, 60)
    }
  } catch { /* keep fallback */ }
}
