// GET /api/now-playing — real-time Spotify status (5s polling from the site).
// Needs Vercel env: SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN.
// Returns 204 when unconfigured so the frontend falls back to Last.fm.
const TOKEN_URL = 'https://accounts.spotify.com/api/token'
const NOW_URL = 'https://api.spotify.com/v1/me/player/currently-playing?market=from_token'

let cached = { token: null, exp: 0 }

async function accessToken() {
  const { SPOTIFY_CLIENT_ID: id, SPOTIFY_CLIENT_SECRET: secret, SPOTIFY_REFRESH_TOKEN: refresh } = process.env
  if (!id || !secret || !refresh) return null
  if (cached.token && Date.now() < cached.exp - 60000) return cached.token
  const r = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: 'Basic ' + Buffer.from(id + ':' + secret).toString('base64'),
    },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refresh }),
  })
  if (!r.ok) return null
  const j = await r.json()
  if (!j.access_token) return null
  cached = { token: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 }
  return cached.token
}

export default async function handler(req, res) {
  try {
    const token = await accessToken()
    if (!token) return res.status(204).end()
    const r = await fetch(NOW_URL, { headers: { Authorization: 'Bearer ' + token } })
    if (r.status === 204) return res.status(200).json({ live: false })
    if (!r.ok) return res.status(204).end()
    const j = await r.json()
    if (!j?.is_playing || !j?.item) return res.status(200).json({ live: false })
    return res.status(200).json({
      live: true,
      title: j.item.name || '',
      artist: (j.item.artists || []).map((a) => a.name).join(', '),
      url: j.item.external_urls?.spotify || null,
    })
  } catch {
    return res.status(204).end()
  }
}
