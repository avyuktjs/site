+++
weight = 20
title = "Dapple"
description = "Ad-free music player I made."
date = 2026-11-12

[taxonomies]
tags = ["web", "wip"]
categories = ["projects"]

[extra]
status = "live"
icon = "icon.png"
url = "https://music.vishaljadhav.me/"
icon_photo = true
+++
**Dapple** is the ad-free music player I built — no ads, no accounts, no algorithm deciding what you hear. It's live at [music.vishaljadhav.me](https://music.vishaljadhav.me/).

What's inside:

- **Two catalogs, one search box** — results and playback come from JioSaavn and Deezer, so both libraries sit behind a single search.
- **Trending the moment you open it** — the home screen pulls trending tracks from `/api/home` while the app bundle is still downloading, so the first screen is never blank.
- **Your stuff never leaves the browser** — library, queue and settings live in local storage, so there's nothing to sign up for.
- **Installable** — ships a web app manifest, so you can add it to your home screen and it opens like a native app.
- **Self-hosted** — it runs on my own server and every API call is proxied through it. No ads, no analytics, no trackers anywhere in the bundle.

Built with React and Vite. [Visit site →](https://music.vishaljadhav.me/)
