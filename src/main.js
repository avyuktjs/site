import './style.css'
import { BASE, esc, md, stripFrontMatter, fetchPosts, track } from './lib.js'
import { PROJECTS } from './data.js'
import { mountActivity } from './activity-mount.jsx'
import { setSEO, articleSchema } from './seo.js'
import { canonicalPath } from './site.js'

let gbLoaded = false
function ensureGuestbook() {
  if (gbLoaded) return
  gbLoaded = true
  import('./guestbook.js').then((m) => m.initGuestbook()).catch((err) => console.warn('[guestbook] failed to load', err))
}

const $ = (s) => document.querySelector(s)

function safeHref(u) {
  const s = String(u || '')
  if (/^\s*(javascript|data|vbscript|file):/i.test(s)) return '#'
  return s
}

function copyLink(url, btn) {
  const abs = url.startsWith('http') ? url : location.origin + url
  const done = () => { btn?.classList?.add('copied'); setTimeout(() => btn?.classList?.remove('copied'), 1200) }
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(abs).then(done, done)
  else done()
}

function shareLink(url, title, btn) {
  const abs = url.startsWith('http') ? url : location.origin + url
  if (navigator.share) navigator.share({ title, url: abs }).catch(() => {})
  else copyLink(abs, btn)
}
window.copyLink = copyLink
window.shareLink = shareLink

const copySVG = `<svg viewBox="0 0 24 24" fill="none"><path d="M16 12.9V17.1C16 20.6 14.6 22 11.1 22H6.9C3.4 22 2 20.6 2 17.1V12.9C2 9.4 3.4 8 6.9 8H11.1C14.6 8 16 9.4 16 12.9Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 6.9V11.1C22 14.6 20.6 16 17.1 16H16V12.9C16 9.4 14.6 8 11.1 8H8V6.9C8 3.4 9.4 2 12.9 2H17.1C20.6 2 22 3.4 22 6.9Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`
const shareSVG = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92c0-1.61-1.31-2.92-2.92-2.92z"/></svg>`

function rowHTML(title, href, date) {
  const ext = /^https?:/.test(href) ? ' target="_blank" rel="noopener"' : ''
  return `<a href="${esc(href)}"${ext} class="list-item"><span class="list-item-title">${esc(title)}</span><span class="list-item-right"><span class="list-item-date">${esc(date)}</span><span class="list-item-actions"><button type="button" class="action-btn" title="Copy link" onclick="event.preventDefault();event.stopPropagation();copyLink('${esc(href)}',this)">${copySVG}</button><button type="button" class="action-btn" title="Share" onclick="event.preventDefault();event.stopPropagation();shareLink('${esc(href)}','${esc(title)}',this)">${shareSVG}</button></span></span></a>`
}

function groupByYear(items) {
  const map = new Map()
  for (const it of items) {
    const y = it.year || (it.date || '').slice(0, 4) || '2026'
    if (!map.has(y)) map.set(y, [])
    map.get(y).push(it)
  }
  return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]))
}

const RECENT_PROJECT_COUNT = 4

function renderProjects() {
  const box = $('#home-projects')
  if (!box) return
  if (!PROJECTS.length) { box.innerHTML = `<p class="empty-note">nothing yet.</p>`; return }
  const recent = PROJECTS.slice(0, RECENT_PROJECT_COUNT)
  box.innerHTML = groupByYear(recent).map(([y, items]) =>
    `<div class="year-group"><div class="year-label">${esc(y)}</div><div class="year-items">${items.map((p) => rowHTML(p.name, safeHref(p.href || p.live || p.github || '#'), p.date || '')).join('')}</div></div>`
  ).join('') + (PROJECTS.length > RECENT_PROJECT_COUNT ? `<p class="empty-note"><a href="/projects">all ${PROJECTS.length} projects →</a></p>` : '')
}

function renderAllProjects() {
  const box = $('#all-projects')
  if (!box) return
  const count = $('#projects-count')
  if (count) count.textContent = PROJECTS.length ? `${PROJECTS.length} project${PROJECTS.length === 1 ? '' : 's'} — newest first` : ''
  if (!PROJECTS.length) { box.innerHTML = `<p class="empty-note">nothing yet.</p>`; return }
  box.innerHTML = groupByYear(PROJECTS).map(([y, items]) =>
    `<div class="year-group"><div class="year-label">${esc(y)}</div><div class="year-items">${items.map((p) => rowHTML(p.name, safeHref(p.href || p.live || p.github || '#'), p.date || '')).join('')}</div></div>`
  ).join('')
}

function fmtDate(iso) {
  const m = String(iso || '').match(/(\d{4})-(\d{2})-(\d{2})/)
  if (m) return `${m[3]}/${m[2]}`
  return iso || ''
}

const RECENT_WRITING_COUNT = 5

function postItems(list) {
  return list.map((p) => {
    const file = p.file || ''
    const slug = file.replace(/\.md$/i, '').toLowerCase()
    return { title: p.title || file, href: `/writings/${encodeURIComponent(slug)}`, file, slug, date: fmtDate(p.date), year: (p.date || '').slice(0, 4) || '2026' }
  })
}

async function renderWriting() {
  const box = $('#recent-posts')
  if (!box) return
  let list = []
  try { list = await fetchPosts() } catch { box.innerHTML = `<p class="empty-note">couldn't load posts.</p>`; return }
  if (!list.length) { box.innerHTML = `<p class="empty-note">nothing here yet.</p>`; return }
  const items = postItems(list).slice(0, RECENT_WRITING_COUNT)
  box.innerHTML = groupByYear(items).map(([y, arr]) =>
    `<div class="year-group"><div class="year-label">${esc(y)}</div><div class="year-items">${arr.map((p) => rowHTML(p.title, p.href, p.date)).join('')}</div></div>`
  ).join('') + (list.length > RECENT_WRITING_COUNT ? `<p class="empty-note"><a href="/writings">all ${list.length} writings →</a></p>` : '')
}

async function renderAllWriting() {
  const box = $('#all-posts')
  if (!box) return
  let list = []
  try { list = await fetchPosts() } catch { box.innerHTML = `<p class="empty-note">couldn't load posts.</p>`; return }
  const count = $('#writings-count')
  if (count) count.textContent = list.length ? `${list.length} post${list.length === 1 ? '' : 's'} — newest first` : ''
  if (!list.length) { box.innerHTML = `<p class="empty-note">nothing here yet.</p>`; return }
  box.innerHTML = groupByYear(postItems(list)).map(([y, arr]) =>
    `<div class="year-group"><div class="year-label">${esc(y)}</div><div class="year-items">${arr.map((p) => rowHTML(p.title, p.href, p.date)).join('')}</div></div>`
  ).join('')
}

function slugToFile(slug) {
  const clean = String(slug || '').split('/').pop().toLowerCase()
  if (!clean || !/^[a-z0-9._-]+\.md$/.test(clean + '.md')) return null
  if (!/^[A-Za-z0-9._-]+\.md$/.test(clean + '.md')) return null
  return clean + '.md'
}

async function loadPost(slugOrFile) {
  const titleEl = $('#post-title'), metaEl = $('#post-meta'), bodyEl = $('#post-body')
  let file = String(slugOrFile || '')
  // accept both "my-post" slugs and legacy "my-post.md" file names
  if (!/\.md$/i.test(file)) {
    const mapped = slugToFile(file)
    file = mapped || ''
  } else {
    file = file.split('/').pop()
  }
  if (!file || !/^[A-Za-z0-9._-]+\.md$/.test(file)) {
    if (titleEl) titleEl.textContent = 'no post picked'
    setSEO({ title: 'Writings — Vishal Jadhav', description: 'Notes and essays by Vishal Jadhav.', path: '/writings' })
    return
  }
  const slug = file.replace(/\.md$/i, '').toLowerCase()
  try {
    const list = await fetchPosts()
    const p = list.find((x) => (x.file || '').toLowerCase() === file.toLowerCase())
      || list.find((x) => (x.file || '').replace(/\.md$/i, '').toLowerCase() === slug)
    if (!p) throw new Error('missing')
    const r = await fetch(`${BASE}posts/` + encodeURIComponent(p.file))
    if (!r.ok) throw new Error('missing')
    // Demote body h1s to h2: the post title above is already the page h1.
    const html = md(stripFrontMatter(await r.text()))
      .replace(/<h1>/g, '<h2>').replace(/<\/h1>/g, '</h2>')
    if (bodyEl) bodyEl.innerHTML = html
    if (titleEl) titleEl.textContent = p?.title || slug
    if (metaEl) metaEl.textContent = p ? `${p.date || ''}${p.tag ? ` · ${p.tag}` : ''}` : ''
    setSEO({
      title: `${p?.title || slug} — Vishal Jadhav`,
      description: p?.blurb || p?.description || `A note by Vishal Jadhav${p?.date ? ` from ${p.date}` : ''}: ${p?.title || slug}.`,
      path: `/writings/${slug}`,
      type: 'article',
      publishedTime: p?.date,
      updatedTime: p?.updated,
      author: 'Vishal Jadhav',
      schema: articleSchema({
        title: p?.title || slug,
        description: p?.blurb || p?.description || '',
        path: `/writings/${slug}`,
        date: p?.date,
        updated: p?.updated,
      }),
    })
  } catch {
    if (titleEl) titleEl.textContent = 'post not found'
    if (metaEl) metaEl.textContent = ''
    if (bodyEl) bodyEl.innerHTML = `<p class="empty-note">that post doesn't exist. <a href="/writings">all writings →</a></p>`
    setSEO({ title: 'Post not found — Vishal Jadhav', description: 'This post does not exist.', path: '/writings', noindex: true })
  }
}

function markNav(view) {
  document.querySelectorAll('[data-nav]').forEach((a) => {
    const key = a.getAttribute('data-nav')
    const active = (view === 'writings' && key === 'writings')
      || (view === 'guestbook' && key === 'guestbook')
      || (view === 'projects' && key === 'projects')
    if (active) a.setAttribute('aria-current', 'page')
    else a.removeAttribute('aria-current')
  })
}

const HOME_SEO = {
  title: 'Vishal Jadhav — Teenage Developer from Nagpur',
  description: 'Vishal Jadhav — teenage developer from Nagpur, India. I build with JavaScript, run Arch Linux, and run Hack Club Nagpur for teenagers who make things.',
  path: '/',
}

function hideAll() {
  for (const id of ['#view-home', '#view-post', '#view-guestbook', '#view-writings', '#view-projects', '#view-404']) {
    const el = $(id)
    if (el) el.hidden = true
  }
}

function currentPath() {
  // Legacy hash URLs (#/projects, #/post?file=x.md) keep working by
  // normalizing to the clean pathname. Section anchors (#projects on the
  // home page) are left alone.
  const h = window.location.hash
  if (h.startsWith('#/')) {
    const [path, qs] = h.slice(1).split('?')
    if (path === '/post') {
      const file = new URLSearchParams(qs || '').get('file') || ''
      const slug = file.replace(/\.md$/i, '').toLowerCase()
      return slug ? `/writings/${slug}` : '/writings'
    }
    return canonicalPath(path || '/')
  }
  return canonicalPath(window.location.pathname || '/')
}

function route() {
  const h = window.location.hash
  const home = $('#view-home'), post = $('#view-post'), gb = $('#view-guestbook'), wr = $('#view-writings'), pr = $('#view-projects'), nf = $('#view-404')
  const hero = $('#site-hero')
  // If we arrived via a legacy hash route, swap the URL to the clean
  // pathname (no reload, back button still works).
  if (h.startsWith('#/')) {
    try { history.replaceState(null, '', currentPath()) } catch {}
  }
  const showHome = (scrollTo) => {
    hideAll()
    if (home) home.hidden = false
    if (hero) hero.hidden = false
    setSEO(HOME_SEO)
    markNav('home')
    if (scrollTo) requestAnimationFrame(() => document.querySelector(scrollTo)?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
    else window.scrollTo(0, 0)
  }
  const showPage = (view, title, desc, path, nav) => {
    hideAll()
    if (view) view.hidden = false
    if (hero) hero.hidden = true
    setSEO({ title, description: desc, path })
    markNav(nav)
    window.scrollTo(0, 0)
  }
  const show404 = () => {
    hideAll()
    if (nf) nf.hidden = false
    if (hero) hero.hidden = true
    setSEO({ title: 'Page not found — Vishal Jadhav', description: 'This page does not exist.', path: window.location.pathname, noindex: true })
    markNav('home')
    window.scrollTo(0, 0)
  }
  // section anchors work from any view: show home, then scroll
  if (h === '#projects' || h === '#writings') {
    showHome(h)
    markNav(h === '#projects' ? 'projects' : 'home')
    return
  }
  const path = currentPath()
  if (path === '/') { showHome(); return }
  if (path === '/guestbook') { showPage(gb, 'Guestbook — Vishal Jadhav', 'Leave a note in the guestbook of Vishal Jadhav.', '/guestbook', 'guestbook'); ensureGuestbook(); return }
  if (path === '/writings') { showPage(wr, 'Writings — Vishal Jadhav', 'Notes and short essays by Vishal Jadhav.', '/writings', 'writings'); return }
  if (path === '/projects') { showPage(pr, 'Projects — Vishal Jadhav', 'Things built by Vishal Jadhav: JavaScript projects and Hack Club Nagpur.', '/projects', 'projects'); return }
  const m = path.match(/^\/writings\/([a-z0-9._-]+)$/)
  if (m) { hideAll(); if (post) post.hidden = false; if (hero) hero.hidden = true; markNav('writings'); window.scrollTo(0, 0); loadPost(m[1]); return }
  // Back-compat: old query-style post URLs some readers may have bookmarked.
  if (path === '/post') {
    const qp = new URLSearchParams(window.location.search).get('file') || ''
    const slug = qp.replace(/\.md$/i, '').toLowerCase()
    if (slug && /^[a-z0-9._-]+$/.test(slug)) {
      try { history.replaceState(null, '', `/writings/${slug}`) } catch {}
      hideAll(); if (post) post.hidden = false; if (hero) hero.hidden = true; markNav('writings'); window.scrollTo(0, 0); loadPost(slug); return
    }
  }
  show404()
}

// Clean internal links use real pathnames (crawlable). Intercept them so
// navigation stays instant without a full page reload.
document.addEventListener('click', (e) => {
  const a = e.target?.closest?.('a[href]')
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
  const href = a.getAttribute('href') || ''
  if (!href.startsWith('/') || href.startsWith('//')) return // external, hash, or relative asset link
  if (a.target === '_blank' || a.hasAttribute('download')) return
  const clean = href.split('?')[0].split('#')[0]
  // Only app pages get SPA navigation; files like /rss.xml, /sitemap.xml,
  // /posts.json load normally in the browser.
  const isPage = clean === '/' || /^\/(projects|writings|guestbook)(\/[a-z0-9._-]+)?\/?$/i.test(clean)
  if (!isPage) return
  e.preventDefault()
  if (href !== window.location.pathname) {
    try { history.pushState(null, '', href) } catch { window.location.href = href; return }
  }
  route()
})
window.addEventListener('popstate', route)
window.addEventListener('hashchange', route)

function theme() {
  const btn = $('#theme-btn')
  const meta = document.querySelector('meta[name="theme-color"]')
  const mq = matchMedia('(prefers-color-scheme: dark)')
  const MODES = ['light', 'dark', 'system']
  const stored = () => { try { return localStorage.getItem('vj-theme') } catch { return null } }
  const mode = () => MODES.includes(stored()) ? stored() : 'system'
  const isDark = () => mode() === 'dark' || (mode() === 'system' && mq.matches)
  const paint = () => {
    const d = isDark(), m = mode()
    document.documentElement.dataset.themeMode = m
    if (d) document.documentElement.dataset.theme = 'dark'
    else document.documentElement.removeAttribute('data-theme')
    if (btn) { btn.setAttribute('aria-label', `theme: ${m} — activate for ${MODES[(MODES.indexOf(m) + 1) % MODES.length]}`); btn.setAttribute('aria-pressed', String(d)) }
    if (meta) meta.setAttribute('content', d ? '#0a0a0b' : '#ffffff')
  }
  const cycle = () => {
    const next = MODES[(MODES.indexOf(mode()) + 1) % MODES.length]
    try { localStorage.setItem('vj-theme', next) } catch {}
    paint()
  }
  paint()
  mq.addEventListener?.('change', () => { if (mode() === 'system') paint() })
  btn?.addEventListener('click', cycle)
  document.addEventListener('keydown', (e) => {
    if ((e.key === 't' || e.key === 'T') && !e.metaKey && !e.ctrlKey && !/input|textarea/i.test(document.activeElement?.tagName || '')) cycle()
  })
}

function hoverVoice() {
  let ctx = null, last = null, lastT = 0
  const ensure = () => {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)() } catch { return null } }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    return ctx
  }
  document.addEventListener('mouseover', (e) => {
    const t = e.target?.closest?.('a,button')
    if (!t || t === last) return
    last = t
    const now = performance.now()
    if (now - lastT < 80) { lastT = now; return }
    lastT = now
    const ac = ensure()
    if (!ac) return
    try {
      const o = ac.createOscillator(), g = ac.createGain()
      o.type = 'sine'; o.frequency.value = 660
      g.gain.setValueAtTime(0.0001, ac.currentTime)
      g.gain.exponentialRampToValueAtTime(0.05, ac.currentTime + 0.015)
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.09)
      o.connect(g); g.connect(ac.destination)
      o.start(); o.stop(ac.currentTime + 0.1)
    } catch {}
  }, { passive: true })
  document.addEventListener('mouseout', (e) => {
    if (e.target?.closest?.('a,button') && !e.relatedTarget?.closest?.('a,button')) last = null
  })
}

function scrollFX() {
  const bar = $('#progress'), top = $('#to-top')
  if (!bar && !top) return
  const onScroll = () => {
    const post = $('#view-post')
    const reading = post && !post.hidden
    if (bar) {
      const h = document.documentElement
      const max = h.scrollHeight - h.clientHeight
      bar.style.transform = `scaleX(${max > 0 && reading ? Math.min(1, h.scrollTop / max) : 0})`
    }
    if (top) {
      const y = window.scrollY || document.documentElement.scrollTop
      if (y > 600) top.setAttribute('data-show', '1')
      else top.removeAttribute('data-show')
    }
  }
  addEventListener('scroll', onScroll, { passive: true })
  top?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }))
  onScroll()
}

function countUp(el, target, dur = 900) {
  const t0 = performance.now()
  const step = (t) => {
    const p = Math.min(1, (t - t0) / dur)
    const e = 1 - Math.pow(1 - p, 3)
    el.textContent = Math.round(target * e).toLocaleString('en-IN')
    if (p < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}

async function contributions() {
  const grid = $('#contrib-grid')
  if (!grid) return
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
  try {
    const c = new AbortController()
    const t = setTimeout(() => c.abort(), 9000)
    const r = await fetch('https://github-contributions-api.jogruber.de/v4/yupskew?y=last', { signal: c.signal })
    clearTimeout(t)
    if (!r.ok) throw new Error('api down')
    const j = await r.json()
    if (!j.contributions?.length) throw new Error('empty')
    const days = j.contributions.slice().sort((a, b) => a.date.localeCompare(b.date))
    const byDate = new Map(days.map((d) => [d.date, d.count ?? 0]))
    // group into Sunday-start weeks
    const weeks = [[]]
    days.forEach((d) => {
      if (new Date(d.date + 'T00:00:00Z').getUTCDay() === 0 && weeks[weeks.length - 1].length) weeks.push([])
      weeks[weeks.length - 1].push(d)
    })
    const todayStr = new Date().toISOString().slice(0, 10)
    // pad first/last week to full 7 rows so Mon/Wed/Fri gutter lines up
    const firstDow = new Date(weeks[0][0].date + 'T00:00:00Z').getUTCDay()
    for (let i = 0; i < firstDow; i++) weeks[0].unshift(null)
    const lastLen = weeks[weeks.length - 1].length
    for (let i = lastLen; i < 7; i++) weeks[weeks.length - 1].push(null)
    let i = 0
    grid.innerHTML = weeks.map((w) =>
      `<div class="contrib-week">${w.map((d) => {
        if (!d) return `<span class="contrib-cell l0" style="opacity:.25" aria-hidden="true"></span>`
        const n = d.count ?? 0
        i++
        const delay = reduceMotion ? 0 : Math.min(1200, i * 6)
        const isToday = d.date === todayStr
        const label = `${n} contribution${n === 1 ? '' : 's'} on ${d.date}`
        return `<span class="contrib-cell l${d.level ?? 0}${isToday ? ' is-today' : ''}" style="--d:${delay}ms" tabindex="0" role="img" aria-label="${esc(label)}" data-count="${n}" data-date="${esc(d.date)}"></span>`
      }).join('')}</div>`
    ).join('')
    requestAnimationFrame(() => grid.classList.add('is-live'))
    // stats: total, streak, best
    let cur = 0
    for (let k = days.length - 1; k >= 0; k--) {
      const ds = days[k].date
      if (k === days.length - 1 && ds !== todayStr && (byDate.get(ds) ?? 0) === 0) continue // allow today empty
      if ((byDate.get(ds) ?? 0) > 0) cur++
      else break
    }
    let best = 0, run = 0
    let bestDay = null, bestCount = 0
    days.forEach((d) => {
      const n = d.count ?? 0
      if (n > bestCount) { bestCount = n; bestDay = d.date }
      if (n > 0) { run++; best = Math.max(best, run) } else run = 0
    })
    const total = j.total?.lastYear ?? days.reduce((s, d) => s + (d.count ?? 0), 0)
    const totalEl = $('#contrib-total')
    if (totalEl) {
      totalEl.innerHTML = `<b id="contrib-count" style="color:var(--heading);font-variant-numeric:tabular-nums">0</b>&nbsp;in the last year`
      countUp(totalEl.querySelector('#contrib-count'), Number(total) || 0, reduceMotion ? 0 : 900)
    }
    const stats = $('#contrib-stats')
    if (stats) {
      stats.hidden = false
      const fmtShort = (ds) => { try { return new Date(ds + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) } catch { return ds } }
      stats.innerHTML =
        `<span class="contrib-stat"><span class="dot"></span><b>${cur}</b><span class="sub">day streak</span></span>` +
        `<span class="contrib-stat"><b>${best}</b><span class="sub">best streak</span></span>` +
        (bestDay ? `<span class="contrib-stat"><b>${bestCount}</b><span class="sub">best · ${esc(fmtShort(bestDay))}</span></span>` : '')
    }
    const monthsEl = $('#contrib-months')
    if (monthsEl) {
      const names = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
      let last = -1
      monthsEl.innerHTML = weeks.map((w) => {
        const first = w.find(Boolean)
        if (!first) return '<span></span>'
        const m = new Date(first.date + 'T00:00:00Z').getUTCMonth()
        if (m === last) return '<span></span>'
        last = m
        return `<span>${names[m]}</span>`
      }).join('')
    }
  } catch {
    grid.innerHTML = `<p class="empty-note">see them on <a href="https://github.com/yupskew" target="_blank" rel="noopener">github →</a></p>`
  }
}

async function reposPanel(login = 'yupskew') {
  const panel = $('#contrib-panel'), stack = $('#contrib-stack')
  const list = $('#contrib-list'), toggle = $('#contrib-toggle')
  if (!panel || !stack || !list || !toggle) return
  const render = (repos, open) => {
    stack.innerHTML = repos.map((r) =>
      r.owner && r.owner.toLowerCase() !== login.toLowerCase()
        ? `<span class="contrib-avatar"><img src="https://github.com/${esc(r.owner)}.png?size=64" alt="" loading="lazy" onerror="this.remove()" /></span>`
        : `<span class="contrib-avatar">${esc((r.name || '?').charAt(0))}</span>`
    ).join('')
    stack.style.display = open ? 'none' : ''
    list.innerHTML = repos.map((r) => {
      const avatar = r.owner && r.owner.toLowerCase() !== login.toLowerCase()
        ? `<span class="contrib-avatar"><img src="https://github.com/${esc(r.owner)}.png?size=64" alt="" loading="lazy" onerror="this.remove()" /></span>`
        : `<span class="contrib-avatar">${esc((r.name || '?').charAt(0))}</span>`
      const inner = `${avatar}<span class="contrib-repo-name">${esc(r.name)}</span><span class="contrib-repo-count">${esc(String(r.count))}</span>`
      return r.href
        ? `<li><a class="contrib-repo" href="${esc(r.href)}" target="_blank" rel="noopener">${inner}</a></li>`
        : `<li><div class="contrib-repo">${inner}</div></li>`
    }).join('')
  }
  let repos = []
  let open = false
  toggle.addEventListener('click', () => {
    open = !open
    toggle.setAttribute('aria-expanded', String(open))
    toggle.setAttribute('aria-label', open ? 'Hide top repositories' : 'Show top repositories')
    list.hidden = !open
    render(repos, open)
  })
  try {
    const c = new AbortController()
    const t = setTimeout(() => c.abort(), 9000)
    const r = await fetch(`https://api.github.com/users/${encodeURIComponent(login)}/events/public?per_page=100`, { signal: c.signal })
    clearTimeout(t)
    if (!r.ok) return
    const events = await r.json()
    const counts = new Map()
    for (const e of events) {
      if (e?.type !== 'PushEvent' || !e?.repo?.name) continue
      const commits = e?.payload?.commits?.length ?? 1
      counts.set(e.repo.name, (counts.get(e.repo.name) ?? 0) + commits)
    }
    repos = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([full, count]) => {
      const [owner, ...rest] = String(full).split('/')
      const name = rest.join('/') || full
      return { name, count, owner, href: `https://github.com/${full}` }
    })
    if (!repos.length) return
    panel.hidden = false
    render(repos, open)
  } catch { /* rate-limited or offline: leave panel hidden */ }
}

function contribTip() {
  const grid = $('#contrib-grid'), tip = $('#contrib-tip')
  if (!grid || !tip) return
  const fmt = (ds) => {
    try { return new Date(ds + 'T00:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) } catch { return ds }
  }
  const show = (cell) => {
    const n = Number(cell.dataset.count || 0)
    tip.innerHTML = n
      ? `<b>${n} contribution${n === 1 ? '' : 's'}</b> <span class="tip-date">· ${esc(fmt(cell.dataset.date))}</span>`
      : `<b>No contributions</b> <span class="tip-date">· ${esc(fmt(cell.dataset.date))}</span>`
    tip.hidden = false
    const r = cell.getBoundingClientRect()
    const half = tip.offsetWidth / 2 || 90
    tip.style.left = Math.min(Math.max(r.left + r.width / 2, half + 8), innerWidth - half - 8) + 'px'
    // tip is position:fixed so use viewport coords directly
    tip.style.top = Math.max(4, r.top - tip.offsetHeight - 12) + 'px'
  }
  const hide = () => { tip.hidden = true }
  grid.addEventListener('pointerover', (e) => {
    const c = e.target.closest?.('.contrib-cell[data-date]')
    if (c) show(c)
  })
  grid.addEventListener('focusin', (e) => {
    const c = e.target.closest?.('.contrib-cell[data-date]')
    if (c) show(c)
  })
  grid.addEventListener('pointerout', hide)
  grid.addEventListener('focusout', hide)
  grid.addEventListener('scroll', hide, true)
}

function liveTime() {
  const el = $('#live-time')
  if (!el) return
  const tick = () => {
    try { el.textContent = new Date().toLocaleTimeString('en-US', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase() + ' in India' } catch {}
  }
  tick()
  setInterval(tick, 10000)
}

renderProjects()
renderAllProjects()
renderWriting()
renderAllWriting()
theme()
track()
hoverVoice()
scrollFX()
if (document.getElementById('github-activity')) {
  mountActivity()
} else {
  contributions()
  reposPanel()
  contribTip()
}
liveTime()
route()
