// ── EDIT ME ─────────────────────────────
// Spotify "last played": manual below, or fill LASTFM_USER + LASTFM_API_KEY
// for live updates (free at https://www.last.fm/api/account/create,
// with Spotify scrobbling to Last.fm enabled).

export const SITE_CONFIG = {
  MANUAL_TRACK: {
    title: "Midnight City",
    artist: "M83",
    url: "https://open.spotify.com/search/M83%20Midnight%20City",
    note: "edit src/config.js to put your real track, or add a Last.fm key for live updates."
  },

  LASTFM_USER: "vishalOnTop",
  LASTFM_API_KEY: "4a6fc211f5a1070bc574ace3b9f30b6d",

  FALLBACK_HASH: "120b056",

  // Set to "yupskew/<repo>" to show your real latest commit in the footer.
  GITHUB_REPO: "",
};
