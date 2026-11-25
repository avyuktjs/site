+++
weight = 20
title = "Dapple"
description = "自作の広告なし音楽プレイヤー。"
date = 2026-11-12

[taxonomies]
tags = ["ウェブ", "wip"]
categories = ["プロジェクト"]

[extra]
status = "live"
icon = "icon.png"
url = "https://music.vishaljadhav.me/"
icon_photo = true
+++
**Dapple** は私が作った広告なしの音楽プレイヤーです — 広告なし、アカウントなし、何を聴くかを決めるアルゴリズムなし。[music.vishaljadhav.me](https://music.vishaljadhav.me/) で公開中。

中身はこんな感じです:

- **2つのカタログ、1つの検索ボックス** — 検索結果と再生は JioSaavn と Deezer から来るので、2つのライブラリが1つの検索に収まります。
- **開くとすぐトレンド** — ホーム画面はバンドルのダウンロード中に `/api/home` からトレンド曲を読み込むので、最初の画面が空になることはありません。
- **データはブラウザの中に** — ライブラリ・キュー・設定はローカルストレージに保存されるので、登録は一切不要です。
- **インストール可能** — Web アプリマニフェスト付き。ホーム画面に追加すればネイティブアプリのように開きます。
- **セルフホスト** — 私のサーバー上で動いていて、API もすべてそのサーバー経由です。バンドル全体に広告もアナリティクスもトラッカーもありません。
React と Vite で作っています。[サイトを見る →](https://music.vishaljadhav.me/)
