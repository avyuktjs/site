+++
weight = 20
title = "Dapple"
description = "Un reproductor de música sin anuncios que hice."
date = 2026-11-12

[taxonomies]
tags = ["web", "wip"]
categories = ["proyectos"]

[extra]
status = "live"
icon = "icon.png"
url = "https://music.vishaljadhav.me/"
icon_photo = true
+++
**Dapple** es el reproductor de música sin anuncios que hice — sin anuncios, sin cuentas, sin algoritmo decidiendo qué escuchas. Está en [music.vishaljadhav.me](https://music.vishaljadhav.me/).

Qué hay dentro:

- **Dos catálogos, un solo buscador** — los resultados y la reproducción vienen de JioSaavn y Deezer, así que ambas bibliotecas caben en una sola búsqueda.
- **Tendencias al abrir** — la portada saca las pistas de tendencia de `/api/home` mientras el bundle todavía se descarga, así que la primera pantalla nunca está vacía.
- **Tus datos no salen del navegador** — la biblioteca, la cola y los ajustes viven en el almacenamiento local, así que no hay nada que registrar.
- **Instalable** — trae manifiesto de aplicación web, así que puedes añadirlo a tu pantalla de inicio y se abre como una app nativa.
- **Autoalojado** — corre en mi propio servidor y cada llamada a la API pasa por él. Sin anuncios, sin analíticas, sin rastreadores en todo el bundle.

Hecho con React y Vite. [Visitar el sitio →](https://music.vishaljadhav.me/)
