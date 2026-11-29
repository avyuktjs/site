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
download = "/downloads/Dapple-Music-6.7.apk"
icon_photo = true
+++
**Dapple** は私が作った音楽プレイヤーです — 検索、キュー、再生を1つのきれいな場所で。[music.vishaljadhav.me](https://music.vishaljadhav.me/) で公開中。

中身はこんな感じです:

- **邪魔しない検索** — 曲やアーティスト、アルバムを探して再生するだけ。
- **開くとすぐトレンド** — ホーム画面はバンドルのダウンロード中に `/api/home` からトレンド曲を読み込むので、最初の画面が空になることはありません。
- **置いた場所に残る** — ライブラリ・キュー・設定はローカルストレージに保存されます。
- **インストール可能** — Web アプリマニフェスト付き。ホーム画面に追加すればネイティブアプリのように開きます。
- **セルフホスト** — 私のサーバー上で動くので、全部自分の管理下にあります。
**Android アプリ** — [APK をダウンロード（16.3 MB）](/downloads/Dapple-Music-6.7.apk)（Android 7.0 以上）。

React と Vite で作っています。[サイトを見る →](https://music.vishaljadhav.me/)
