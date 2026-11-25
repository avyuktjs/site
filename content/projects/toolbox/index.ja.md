+++
weight = 15
title = "Toolbox"
description = "5つの棚に分かれた38個の無料Webツール — ダウンローダー、DevTools、画像、デザイン、テキスト。"
date = 2026-11-25

[taxonomies]
tags = ["ウェブ", "wip"]
categories = ["プロジェクト"]

[extra]
status = "live"
icon = "icon.png"
icon_photo = true
url = "https://toolbox.vishaljadhav.me/"
source = "https://github.com/avyuktjs/Toolbox"
+++
**Toolbox** は、アカウントも登録も不要で開くだけですぐ使える、無料のWebツール38個を集めた成長中の棚です。[toolbox.vishaljadhav.me](https://toolbox.vishaljadhav.me/) で公開中です。

ツールは5つの棚に分かれています：

- **MediaTools** — 動画・音声リンク用の `/downloader`（MP4、WebM、MP3、WAV、AAC）とローカルファイル用の FFmpeg `/convert` ベンチ。
- **DevTools** — JSON、正規表現、JWT、cron、diff、ハッシュ、Base64、URLエンコード、UUID、タイムスタンプ、chmod、slugify、パスワード、QRコード、行操作、JSON ↔ YAML ↔ TOML ↔ CSV 変換。
- **ImageTools** — クロップ、圧縮、編集、EXIF、パレット、ASCII、ウォーターマーク、favicon、画像→PDF、PDFの結合・分割、プレースホルダー。
- **DesignTools** — グラデーション、シャドウ、色の段階、WCAGコントラストチェック。
- **TextTools** — Markdownプレビュー、単語数カウント、ケース変換、loremジェネレーター。

ほとんどのツールはブラウザ内で動くので、ファイルがタブの外に出ることはありません。サーバーを使うのはダウンローダーとコンバーターのみで、そのファイルは15分後に削除されます。⌘K / Ctrl-K で全ツールを検索できます。

Next.js 16、React 19、TypeScript、Tailwind CSS v4 で作成。[GitHubのソース](https://github.com/avyuktjs/Toolbox)。
