// GET /api/auth — one-click Spotify login. Visit once after setting
// SPOTIFY_CLIENT_ID in Vercel env (redirect URI must be registered in the
// Spotify dashboard as https://<your-domain>/api/callback).
export default function handler(req, res) {
  const proto = req.headers['x-forwarded-proto'] || 'https'
  const redirect = `${proto}://${req.headers.host}/api/callback`
  const q = new URLSearchParams({
    response_type: 'code',
    client_id: process.env.SPOTIFY_CLIENT_ID || '',
    scope: 'user-read-currently-playing user-read-playback-state',
    redirect_uri: redirect,
  })
  res.redirect(`https://accounts.spotify.com/authorize?${q}`)
}
