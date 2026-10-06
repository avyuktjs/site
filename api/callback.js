// GET /api/callback?code=... — exchanges the Spotify code for tokens and
// shows the refresh token to paste into Vercel env as SPOTIFY_REFRESH_TOKEN.
export default async function handler(req, res) {
  const { SPOTIFY_CLIENT_ID: id, SPOTIFY_CLIENT_SECRET: secret } = process.env
  const proto = req.headers['x-forwarded-proto'] || 'https'
  const redirect = `${proto}://${req.headers.host}/api/callback`
  const code = req.query.code
  if (!code) return res.status(400).send('missing code — <a href="/api/auth">try again</a>')
  try {
    const r = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: 'Basic ' + Buffer.from(id + ':' + secret).toString('base64'),
      },
      body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: redirect }),
    })
    const j = await r.json()
    if (!j.refresh_token) return res.status(500).send('no refresh token: ' + JSON.stringify(j))
    res.setHeader('Content-Type', 'text/html')
    res.send(`<p>paste this into Vercel env as <b>SPOTIFY_REFRESH_TOKEN</b>:</p><pre>${j.refresh_token}</pre>`)
  } catch {
    res.status(500).send('token exchange failed')
  }
}
