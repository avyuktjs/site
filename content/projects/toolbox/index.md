+++
weight = 15
title = "Toolbox"
description = "38 free web tools on five shelves — downloader, DevTools, image, design and text utilities."
date = 2026-11-25

[taxonomies]
tags = ["web", "wip"]
categories = ["projects"]

[extra]
status = "live"
icon = "icon.png"
icon_photo = true
url = "https://toolbox.vishaljadhav.me/"
source = "https://github.com/avyuktjs/Toolbox"
+++
**Toolbox** is a growing shelf of 38 free, instant web tools — no accounts, no sign-up, just open and use. It's live at [toolbox.vishaljadhav.me](https://toolbox.vishaljadhav.me/).

The bench is split into five shelves:

- **MediaTools** — a `/downloader` for video and audio links (MP4, WebM, MP3, WAV, AAC) and an FFmpeg `/convert` bench for local files.
- **DevTools** — JSON, regex, JWT, cron, diff, hashes, Base64, URL encoding, UUIDs, timestamps, chmod, slugify, passwords, QR codes, line utilities and JSON ↔ YAML ↔ TOML ↔ CSV conversion.
- **ImageTools** — crop, compress, redact, EXIF, palette, ASCII, watermark, favicons, images-to-PDF, PDF merging/splitting and placeholders.
- **DesignTools** — gradients, shadows, shade ladders and WCAG contrast checks.
- **TextTools** — Markdown preview, word counter, case converter and lorem generator.

Nearly everything runs in your browser, so your files never leave the tab. Only the downloader and converter use a server, and their files are deleted after 15 minutes. Press ⌘K / Ctrl-K to search the whole bench.

Built with Next.js 16, React 19, TypeScript and Tailwind CSS v4. [Source on GitHub](https://github.com/avyuktjs/Toolbox).
