import { initializeApp, getApps } from 'firebase/app'
import {
  getFirestore, collection, addDoc, deleteDoc, doc,
  query, orderBy, limit, onSnapshot, serverTimestamp,
} from 'firebase/firestore'
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged } from 'firebase/auth'
import { esc } from './lib.js'

// One backend for auth + data. No Clerk, no pop-up SDK quirks:
// Firebase creates the user on first Google sign-in automatically,
// so there is no sign-in-vs-sign-up split to get wrong.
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
    user.displayName ||
    (user.email || '').split('@')[0] ||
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

  const dbReady = Boolean(FB.apiKey && FB.projectId)
  if (!dbReady) {
    console.warn('[guestbook] VITE_FIREBASE_* missing — local mode')
    return initLocal(authEl, form, list, msg, count)
  }
  const app = getApps().length ? getApps()[0] : initializeApp({ ...FB })
  const db = getFirestore(app)
  const auth = getAuth(app)
  return initShared({ authEl, form, list, msg, count, auth, db })
}

/* ---------- shared mode ---------- */

function initShared({ authEl, form, list, msg, count, auth, db }) {
  let me = auth.currentUser || null
  let lastEntries = []

  const googleSVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.9-.1-1.5-.3-2.3H12v4.5h6.5c-.1 1.1-.8 2.7-2.4 3.8l-.1.1 3.5 2.7.2.1c2.2-2 3.8-5 3.8-8.9z"/><path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.8-2.9c-1 .7-2.4 1.2-4.1 1.2-3.1 0-5.8-2.1-6.8-5l-.1.1-3.6 2.8v.1C3.5 21.5 7.5 24 12 24z"/><path fill="#FBBC05" d="M5.2 14.4c-.2-.7-.4-1.5-.4-2.4s.1-1.7.4-2.4l-.1-.1-3.6-2.8-.1.1C.5 8.7 0 10.3 0 12s.5 3.3 1.4 4.7l3.8-2.3z"/><path fill="#EA4335" d="M12 4.7c1.8 0 3 .8 3.7 1.4l3.3-3.2C17.9 1.1 15.2 0 12 0 7.5 0 3.5 2.5 1.4 6.7l3.8 2.9c1-2.8 3.7-4.9 6.8-4.9z"/></svg>`

  const errNote = (text) => {
    if (!authEl || authEl.querySelector('.gb-auth-err')) return
    const s = document.createElement('span')
    s.className = 'gb-auth-err'
    s.textContent = text
    authEl.appendChild(s)
    setTimeout(() => s.remove(), 9000)
  }

  // Google login in a popup. The page never navigates; Firebase resolves
  // with the user directly — first-timers get an account automatically.
  const goGoogle = async (btn) => {
    if (btn) btn.disabled = true
    try {
      await signInWithPopup(auth, new GoogleAuthProvider())
      // UI updates via onAuthStateChanged below — nothing else to do here.
    } catch (e) {
      console.warn('[guestbook] google login failed', e)
      const code = e?.code || ''
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        /* dismissed — stay silent */
      } else if (code === 'auth/popup-blocked' || code === 'auth/popup-window-blocked') {
        errNote('popup was blocked — allow popups for this site, then retry.')
      } else if (code === 'auth/operation-not-allowed') {
        errNote('google login is off — owner: Firebase console → Authentication → enable Google.')
      } else if (code === 'auth/unauthorized-domain') {
        errNote('this domain isn’t allowlisted — owner: Firebase console → Authentication → Settings → Authorized domains.')
      } else {
        errNote(`google login failed (${code || 'unknown'}) — retry in a bit.`)
      }
    } finally {
      if (btn) btn.disabled = false
    }
  }

  const renderAuth = () => {
    if (!authEl) return
    if (!me) {
      authEl.innerHTML =
        `<p class="gb-auth-note">sign in to leave a note — everyone sees it.</p>` +
        `<button type="button" id="gb-google" class="gb-google">${googleSVG}<span>login with google</span></button>`
      msg.disabled = true
      msg.placeholder = 'sign in to write something…'
      const g = authEl.querySelector('#gb-google')
      g?.addEventListener('click', () => goGoogle(g))
    } else {
      const name = displayName(me)
      authEl.innerHTML =
        `<span class="gb-user">` +
        `<span class="gb-username">${esc(name)}</span>` +
        `</span>`
      msg.disabled = false
      msg.placeholder = `say something nice, ${name}…`
    }
  }

  const entryHTML = (id, e, mine) => {
    return (
      `<div class="guestbook-entry" data-id="${esc(id)}">` +
      `<div class="guestbook-entry-head">` +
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
    const myId = me?.uid
    // × shows only on your own entries — and the rules enforce the same.
    list.innerHTML = entries
      .map((e) => entryHTML(e.id, e, Boolean(myId && e.userId && e.userId === myId)))
      .join('')
  }

  const subscribe = () => {
    list.innerHTML = `<p class="empty-note">loading…</p>`
    try {
      const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'), limit(50))
      onSnapshot(q,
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
    if (!me) return
    const text = msg.value.trim().slice(0, MAX_MSG)
    if (!text) return
    const btn = form.querySelector('button[type="submit"]')
    if (btn) { btn.disabled = true; btn.textContent = 'signing…' }
    try {
      await addDoc(collection(db, COLLECTION), {
        name: displayName(me),
        msg: text,
        userId: me.uid,
        ownerUid: me.uid,
        createdAt: serverTimestamp(),
      })
      msg.value = ''
      tickCount()
    } catch (err) {
      console.warn('[guestbook] post failed', err)
      const code = err?.code || 'unknown'
      errNote(code === 'permission-denied'
        ? 'post blocked by database rules — owner: publish latest firestore.rules.'
        : `couldn't post (${code}) — retry in a bit.`)
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'sign →' }
    }
  })

  list.addEventListener('click', async (e) => {
    const btn = e.target?.closest?.('[data-del]')
    if (!btn || !me) return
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

  // single source of truth for auth state — no polling, no watchers.
  onAuthStateChanged(auth, (u) => {
    me = u
    renderAuth()
    renderList(lastEntries)
  })
  renderAuth()
  subscribe()
}

/* ---------- local fallback (pre-auth behavior) ---------- */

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
