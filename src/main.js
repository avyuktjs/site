import './style.css'
import { BASE, esc, md, stripFrontMatter, fetchPosts, track } from './lib.js'
import { PROJECTS } from './data.js'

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

function renderProjects() {
  const box = $('#home-projects')
  if (!box) return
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

async function renderWriting() {
  const box = $('#recent-posts')
  if (!box) return
  let list = []
  try { list = await fetchPosts() } catch { box.innerHTML = `<p class="empty-note">couldn't load posts.</p>`; return }
  if (!list.length) { box.innerHTML = `<p class="empty-note">nothing here yet.</p>`; return }
  const items = list.map((p) => ({ title: p.title || p.file, href: `#/post?file=${encodeURIComponent(p.file)}`, date: fmtDate(p.date), year: (p.date || '').slice(0, 4) || '2026' }))
  box.innerHTML = groupByYear(items).map(([y, arr]) =>
    `<div class="year-group"><div class="year-label">${esc(y)}</div><div class="year-items">${arr.map((p) => rowHTML(p.title, p.href, p.date)).join('')}</div></div>`
  ).join('')
}

async function loadPost(file) {
  const titleEl = $('#post-title'), metaEl = $('#post-meta'), bodyEl = $('#post-body')
  const clean = String(file || '').split('/').pop()
  if (!clean || !/^[A-Za-z0-9._-]+\.md$/.test(clean)) {
    if (titleEl) titleEl.textContent = 'no post picked'
    return
  }
  try {
    const list = await fetchPosts()
    const p = list.find((x) => x.file === clean)
    const r = await fetch(`${BASE}posts/` + encodeURIComponent(clean))
    if (!r.ok) throw new Error('missing')
    if (bodyEl) bodyEl.innerHTML = md(stripFrontMatter(await r.text()))
    if (titleEl) titleEl.textContent = p?.title || clean
    if (metaEl) metaEl.textContent = p ? `${p.date || ''}` : ''
    document.title = `${p?.title || 'post'} — Vishal Jadhav`
  } catch {
    if (titleEl) titleEl.textContent = 'post not found'
  }
}

function route() {
  const h = window.location.hash
  if (h && !h.startsWith('#/')) return
  const [path, qs] = (h.replace(/^#/, '') || '/').split('?')
  const isPost = path === '/post'
  const home = $('#view-home'), post = $('#view-post')
  if (home) home.hidden = isPost
  if (post) post.hidden = !isPost
  if (isPost) loadPost(new URLSearchParams(qs || '').get('file'))
  else document.title = 'Vishal Jadhav — Teenage Developer'
  window.scrollTo(0, 0)
}
window.addEventListener('hashchange', route)

function theme() {
  const btn = $('#theme-btn')
  const meta = document.querySelector('meta[name="theme-color"]')
  const apply = (dark) => {
    if (dark) document.documentElement.dataset.theme = 'dark'
    else document.documentElement.removeAttribute('data-theme')
    if (btn) { btn.setAttribute('aria-label', dark ? 'switch to light theme' : 'switch to dark theme'); btn.setAttribute('aria-pressed', String(dark)) }
    if (meta) meta.setAttribute('content', dark ? '#0a0a0b' : '#ffffff')
    try { localStorage.setItem('vj-theme', dark ? 'dark' : 'light') } catch {}
  }
  apply(document.documentElement.dataset.theme === 'dark')
  btn?.addEventListener('click', () => apply(document.documentElement.dataset.theme !== 'dark'))
  document.addEventListener('keydown', (e) => {
    if ((e.key === 't' || e.key === 'T') && !e.metaKey && !e.ctrlKey && !/input|textarea/i.test(document.activeElement?.tagName || '')) apply(document.documentElement.dataset.theme !== 'dark')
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

async function contributions() {
  const grid = $('#contrib-grid')
  if (!grid) return
  try {
    const c = new AbortController()
    const t = setTimeout(() => c.abort(), 9000)
    const r = await fetch('https://github-contributions-api.jogruber.de/v4/yupskew?y=last', { signal: c.signal })
    clearTimeout(t)
    if (!r.ok) throw new Error('api down')
    const j = await r.json()
    if (!j.contributions?.length) throw new Error('empty')
    const weeks = [[]]
    j.contributions.forEach((d) => {
      if (new Date(d.date + 'T00:00:00Z').getUTCDay() === 0 && weeks[weeks.length - 1].length) weeks.push([])
      weeks[weeks.length - 1].push(d)
    })
    grid.innerHTML = weeks.map((w) =>
      `<div class="contrib-week">${w.map((d) => {
        const n = d.count ?? 0
        return `<span class="contrib-cell l${d.level ?? 0}" data-count="${n}" data-date="${esc(d.date)}"></span>`
      }).join('')}</div>`
    ).join('')
    const total = $('#contrib-total')
    if (total && j.total?.lastYear != null) total.textContent = `${Number(j.total.lastYear).toLocaleString('en-IN')} in the last year`
    const monthsEl = $('#contrib-months')
    if (monthsEl) {
      const names = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
      let last = -1
      monthsEl.innerHTML = weeks.map((w) => {
        if (!w.length) return '<span></span>'
        const m = new Date(w[0].date + 'T00:00:00Z').getUTCMonth()
        if (m === last) return '<span></span>'
        last = m
        return `<span>${names[m]}</span>`
      }).join('')
    }
  } catch {
    grid.innerHTML = `<p class="empty-note">see them on <a href="https://github.com/yupskew" target="_blank" rel="noopener">github →</a></p>`
  }
}

function contribTip() {
  const grid = $('#contrib-grid'), tip = $('#contrib-tip')
  if (!grid || !tip) return
  const fmt = (ds) => {
    try { return new Date(ds + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) } catch { return ds }
  }
  const show = (cell) => {
    const n = Number(cell.dataset.count || 0)
    tip.textContent = n ? `${n} commit${n === 1 ? '' : 's'} · ${fmt(cell.dataset.date)}` : `nothing · ${fmt(cell.dataset.date)}`
    tip.hidden = false
    const r = cell.getBoundingClientRect()
    const half = tip.offsetWidth / 2 || 70
    tip.style.left = Math.min(Math.max(r.left + r.width / 2, half + 8), innerWidth - half - 8) + 'px'
    tip.style.top = Math.max(4, r.top - tip.offsetHeight - 10) + 'px'
  }
  const hide = () => { tip.hidden = true }
  grid.addEventListener('pointerover', (e) => {
    const c = e.target.closest?.('.contrib-cell[data-date]')
    if (c) show(c)
  })
  grid.addEventListener('pointerout', hide)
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
renderWriting()
theme()
track()
hoverVoice()
scrollFX()
contributions()
contribTip()
liveTime()
route()
