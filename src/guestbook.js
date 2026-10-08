import { Clerk } from '@clerk/clerk-js'
import { ui } from '@clerk/ui'
import { initializeApp, getApps } from 'firebase/app'
import {
  getFirestore, collection, addDoc, deleteDoc, doc,
  query, orderBy, limit, onSnapshot, serverTimestamp,
} from 'firebase/firestore'
import { getAuth, signInAnonymously } from 'firebase/auth'
import { esc } from './lib.js'

const CLERK_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || ''
const FB = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
}
const MAX_MSG = 280
const COLLECTION = 'guestbook'
const LOCAL_KEY = 'vj-guestbook'

const $ = (s) => document.querySelector(s)

function fmtDate(ts) {
  try {
    return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  } catch { return '' }
}

function displayName(user) {
  if (!user) return 'anon'
  return (
    user.username ||
    [user.firstName, user.lastName].filter(Boolean).join(' ') ||
    user.primaryEmailAddress?.emailAddress?.split('@')[0] ||
    'anon'
  ).slice(0, 40)
}

/* ---------- local fallback (used when env keys are missing) ---------- */

function loadLocal() {
  try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]') } catch { return [] }
}
function saveLocal(entries) {
  try { localStorage.setItem(LOCAL_KEY, JSON.stringify(entries.slice(0, 50))) } catch {}
}

/* ---------- main ---------- */

export async function initGuestbook() {
  const authEl = $('#guestbook-auth')
  const form = $('#guestbook-form')
  const list = $('#guestbook-list')
  const msg = $('#guestbook-msg')
  const count = $('#guestbook-count')
  if (!form || !list || !msg) return

  const clerkReady = Boolean(CLERK_KEY)
  const dbReady = Boolean(FB.apiKey && FB.projectId)

  /* ----- shared (Clerk + Firestore) mode ----- */
  if (clerkReady && dbReady) {
    let clerk
    try {
      clerk = new Clerk(CLERK_KEY)
      // bundle Clerk's UI locally: mounting components without this
      // throws "Clerk was not loaded with Ui components"
      await clerk.load({ ui })
    } catch (err) {
      console.warn('[guestbook] clerk failed to load, using local mode', err)
      return initLocal(authEl, form, list, msg, count,
        'sign-in failed to load — disable adblock for this site, check the key, then reload. (F12 → console for details)')
    }
    const app = getApps().length ? getApps()[0] : initializeApp({ ...FB })
    const db = getFirestore(app)
    // anonymous session per browser: proves "same browser" to Firestore rules
    // so deletes are owner-only server-side, not just hidden in the UI.
    // (needs the Anonymous toggle in Firebase console → Authentication.)
    let anonUid = ''
    try {
      const cred = await signInAnonymously(getAuth(app))
      anonUid = cred.user.uid
    } catch (err) {
      console.warn('[guestbook] anon auth failed — deletes will be rejected', err)
    }
    return initShared({ authEl, form, list, msg, count, clerk, db, anonUid })
  }

  /* ----- fallback: keep the old per-browser behavior, never break ----- */
  if (!clerkReady) console.warn('[guestbook] VITE_CLERK_PUBLISHABLE_KEY missing — local mode')
  if (!dbReady) console.warn('[guestbook] VITE_FIREBASE_* missing — local mode')
  return initLocal(authEl, form, list, msg, count)
}

/* ---------- shared mode ---------- */

function initShared({ authEl, form, list, msg, count, clerk, db, anonUid }) {
  let unsub = null
  let lastEntries = []
  // set when we auto-reloaded after a login whose handshake never reached this tab
  let reloadedOnce = false
  try {
    reloadedOnce = sessionStorage.getItem('vj-gb-reloaded') === '1'
    sessionStorage.removeItem('vj-gb-reloaded')
  } catch {}


  const googleSVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.9-.1-1.5-.3-2.3H12v4.5h6.5c-.1 1.1-.8 2.7-2.4 3.8l-.1.1 3.5 2.7.2.1c2.2-2 3.8-5 3.8-8.9z"/><path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.8-2.9c-1 .7-2.4 1.2-4.1 1.2-3.1 0-5.8-2.1-6.8-5l-.1.1-3.6 2.8v.1C3.5 21.5 7.5 24 12 24z"/><path fill="#FBBC05" d="M5.2 14.4c-.2-.7-.4-1.5-.4-2.4s.1-1.7.4-2.4l-.1-.1-3.6-2.8-.1.1C.5 8.7 0 10.3 0 12s.5 3.3 1.4 4.7l3.8-2.3z"/><path fill="#EA4335" d="M12 4.7c1.8 0 3 .8 3.7 1.4l3.3-3.2C17.9 1.1 15.2 0 12 0 7.5 0 3.5 2.5 1.4 6.7l3.8 2.9c1-2.8 3.7-4.9 6.8-4.9z"/></svg>`

  // popup auth finishes outside this tab's JS flow (postMessage + reload),
  // so watch for the session instead of assuming it's there already.
  let pollTimer = null
  const stopPoll = () => { if (pollTimer) { clearInterval(pollTimer); pollTimer = null } }
  const watchForSession = (btn, popup) => {
    stopPoll()
    let waited = 0
    const finish = (ok) => {
      stopPoll()
      if (ok) { renderAuth(); renderList(lastEntries) }
      else if (btn && btn.isConnected) { btn.disabled = false }
      else renderAuth()
    }
    pollTimer = setInterval(async () => {
      waited += 1
      if (clerk.user) { finish(true); return }
      if (waited % 3 === 0) {
        try { await clerk.client?.reload() } catch {}
        if (clerk.user) { finish(true); return }
      }
      if (popup.closed) {
        try { await clerk.client?.reload() } catch {}
        if (clerk.user) { finish(true); return }
        if (waited > 6) {
          stopPoll()
          if (!reloadedOnce) {
            // handshake never reached this tab (blockers) — one same-page
            // reload picks up the session; guarded so it can never loop
            try { sessionStorage.setItem('vj-gb-reloaded', '1') } catch {}
            window.location.reload()
            return
          }
          if (!authEl.querySelector('.gb-auth-err')) {
            const s = document.createElement('span')
            s.className = 'gb-auth-err'
            s.textContent = 'sign-in didn’t stick — disable adblock/shields for this site and try again.'
            authEl.appendChild(s)
          }
          if (btn && btn.isConnected) btn.disabled = false
        }
      }
      if (waited > 90) finish(false)
    }, 1000)
  }

  // google login in a popup via the sign-in attempt resource:
  // page never navigates, session activates inline on completion
  const goGoogle = async (btn) => {
    const errNote = (e) => {
      if (!authEl || authEl.querySelector('.gb-auth-err')) return
      const s = document.createElement('span')
      s.className = 'gb-auth-err'
      const why = (e && (e.message || e.code)) ? ` (${String(e.message || e.code).slice(0, 120)})` : ''
      s.textContent = `google login failed${why} — enable Google in Clerk dashboard → SSO connections, then retry.`
      authEl.appendChild(s)
    }
    if (btn) { btn.disabled = true }
    try {
      const here = window.location.href
      // open the popup synchronously (user gesture) so blockers allow it,
      // then let Clerk run the Google flow inside it
      const popup = window.open('about:blank', 'clerk-oauth', 'width=500,height=620,menubar=no,toolbar=no')
      if (!popup) throw new Error('popup was blocked by the browser — allow popups for this site')
      let attempt = clerk.client.signIn
      if (!attempt || typeof attempt.create !== 'function') { try { popup.close() } catch {} throw new Error('no sign-in attempt available') }
      if (!attempt.id) {
        attempt = await attempt.create({
          strategy: 'oauth_google',
          redirectUrl: here,
        })
      }
      await attempt.authenticateWithPopup({
        strategy: 'oauth_google',
        redirectUrl: here,
        redirectUrlComplete: here,
        popup,
      })
      // popup resolves on launch, not on completion — watch for the session
      watchForSession(btn, popup)
    } catch (e) { console.warn('[guestbook] google popup failed', e); errNote(e) }
    finally { if (btn && !pollTimer) btn.disabled = false }
  }

  const signedOutHTML =
    `<p class="gb-auth-note">sign in to leave a note — everyone sees it.</p>` +
    `<button type="button" id="gb-google" class="gb-google">${googleSVG}<span>login with google</span></button>`

  const renderAuth = () => {
    const user = clerk.user
    if (!authEl) return
    if (!user) {
      authEl.innerHTML = signedOutHTML
      msg.disabled = true
      msg.placeholder = 'sign in to write something…'
      const g = authEl.querySelector('#gb-google')
      g?.addEventListener('click', () => goGoogle(g))
    } else {
      const name = displayName(user)
      const photo = user.imageUrl || ''
      authEl.innerHTML =
        `<span class="gb-user">` +
        (photo ? `<img class="gb-avatar" src="${esc(photo)}" alt="" loading="lazy" />` : `<span class="gb-avatar gb-avatar-fb">${esc(name.charAt(0).toUpperCase())}</span>`) +
        `<span class="gb-username">${esc(name)}</span>` +
        `</span>`
      msg.disabled = false
      msg.placeholder = `say something nice, ${name}…`
    }
  }

  const entryHTML = (id, e, mine) => {
    const photo = e.photo || ''
    const avatar = photo
      ? `<img class="gb-avatar" src="${esc(photo)}" alt="" loading="lazy" onerror="this.remove()" />`
      : `<span class="gb-avatar gb-avatar-fb">${esc((e.name || '?').charAt(0).toUpperCase())}</span>`
    return (
      `<div class="guestbook-entry" data-id="${esc(id)}">` +
      `<div class="guestbook-entry-head">${avatar}` +
      `<span class="guestbook-entry-name">${esc(e.name || 'anon')}</span>` +
      `<span class="guestbook-entry-date">${esc(fmtDate(e.ts))}</span>` +
      (mine ? `<button type="button" class="gb-del" data-del="${esc(id)}" title="delete" aria-label="delete entry">×</button>` : '') +
      `</div><p class="guestbook-entry-msg">${esc(e.msg || '')}</p></div>`
    )
  }

  const renderList = (entries) => {
    if (!entries.length) {
      list.innerHTML = `<p class="empty-note">no entries yet — be the first.</p>`
      return
    }
    const myId = clerk.user?.id
    // × shows only when BOTH hold: same Clerk user AND same browser session
    // that created the entry — so it can never lie (rules enforce the same).
    list.innerHTML = entries
      .map((e) => entryHTML(e.id, e, Boolean(
        myId && e.userId && e.userId === myId &&
        anonUid && e.ownerUid && e.ownerUid === anonUid,
      )))
      .join('')
  }

  const subscribe = () => {
    if (unsub) unsub()
    list.innerHTML = `<p class="empty-note">loading…</p>`
    try {
      const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'), limit(50))
      unsub = onSnapshot(q,
        (snap) => {
          lastEntries = snap.docs.map((d) => {
            const data = d.data() || {}
            const ts = typeof data.createdAt?.toMillis === 'function' ? data.createdAt.toMillis() : Date.now()
            return { id: d.id, ...data, ts }
          })
          renderList(lastEntries)
        },
        () => { list.innerHTML = `<p class="empty-note">couldn't load entries. check firestore rules / config.</p>` },
      )
    } catch {
      list.innerHTML = `<p class="empty-note">couldn't load entries.</p>`
    }
  }

  const tickCount = () => {
    if (count) count.textContent = `${msg.value.length} / ${MAX_MSG}`
  }
  msg.addEventListener('input', tickCount)
  tickCount()

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const user = clerk.user
    if (!user) return
    const text = msg.value.trim().slice(0, MAX_MSG)
    if (!text) return
    const btn = form.querySelector('button[type="submit"]')
    if (btn) { btn.disabled = true; btn.textContent = 'signing…' }
    try {
      await addDoc(collection(db, COLLECTION), {
        name: displayName(user),
        msg: text,
        userId: user.id,
        photo: user.imageUrl || '',
        ownerUid: anonUid,
        createdAt: serverTimestamp(),
      })
      msg.value = ''
      tickCount()
    } catch (err) {
      console.warn('[guestbook] post failed', err)
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'sign →' }
    }
  })

  list.addEventListener('click', async (e) => {
    const btn = e.target?.closest?.('[data-del]')
    if (!btn || !clerk.user) return
    const id = btn.getAttribute('data-del')
    btn.disabled = true
    try {
      await deleteDoc(doc(db, COLLECTION, id))
    } catch (err) {
      console.warn('[guestbook] delete failed', err)
      btn.disabled = false
      btn.textContent = '!'
      setTimeout(() => { btn.textContent = '×' }, 2000)
    }
  })

  clerk.addListener(() => { renderAuth(); renderList(lastEntries) })
  // returning to the tab (popup closed, focus back): sync UI if session landed
  window.addEventListener('focus', () => { if (clerk.user) { renderAuth(); renderList(lastEntries) } })
  renderAuth()
  subscribe()
}

/* ---------- local fallback (pre-Clerk behavior) ---------- */

function initLocal(authEl, form, list, msg, count, note) {
  if (authEl) {
    authEl.innerHTML = `<p class="gb-auth-note">${esc(note || 'leave a note — it stays in your browser.')}</p>`
    authEl.hidden = false
  }
  if (count) count.textContent = `0 / ${MAX_MSG}`
  msg.disabled = false
  msg.addEventListener('input', () => {
    if (count) count.textContent = `${msg.value.length} / ${MAX_MSG}`
  })
  const render = () => {
    const entries = loadLocal()
    if (!entries.length) {
      list.innerHTML = `<p class="empty-note">no entries yet — be the first.</p>`
      return
    }
    list.innerHTML = entries.map((e) =>
      `<div class="guestbook-entry"><div class="guestbook-entry-head">` +
      `<span class="guestbook-entry-name">${esc(e.name || 'anon')}</span>` +
      `<span class="guestbook-entry-date">${esc(fmtDate(e.ts))}</span>` +
      `</div><p class="guestbook-entry-msg">${esc(e.msg || '')}</p></div>`
    ).join('')
  }
  form.addEventListener('submit', (e) => {
    e.preventDefault()
    const text = msg.value.trim().slice(0, MAX_MSG)
    if (!text) return
    const entries = loadLocal()
    entries.unshift({ name: 'anon', msg: text, ts: Date.now() })
    saveLocal(entries)
    render()
    msg.value = ''
    if (count) count.textContent = `0 / ${MAX_MSG}`
  })
  render()
}
