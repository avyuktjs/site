+++
weight = 15
title = "Toolbox"
description = "38 herramientas web gratuitas en cinco estantes: descargador, DevTools, imagen, diseño y texto."
date = 2026-11-25

[taxonomies]
tags = ["web", "wip"]
categories = ["proyectos"]

[extra]
status = "live"
icon = "icon.png"
icon_photo = true
url = "https://toolbox.vishaljadhav.me/"
source = "https://github.com/avyuktjs/Toolbox"
+++
**Toolbox** es una colección en crecimiento de 38 herramientas web gratuitas e instantáneas: sin cuentas ni registro, solo abres y usas. Está en [toolbox.vishaljadhav.me](https://toolbox.vishaljadhav.me/).

El banco se divide en cinco estantes:

- **MediaTools** — un `/downloader` para enlaces de vídeo y audio (MP4, WebM, MP3, WAV, AAC) y un banco FFmpeg `/convert` para archivos locales.
- **DevTools** — JSON, regex, JWT, cron, diff, hashes, Base64, codificación de URL, UUID, marcas de tiempo, chmod, slugify, contraseñas, códigos QR, utilidades de líneas y conversión JSON ↔ YAML ↔ TOML ↔ CSV.
- **ImageTools** — recorte, compresión, ocultado, EXIF, paletas, ASCII, marcas de agua, favicons, imágenes a PDF, fusión/división de PDFs y placeholders.
- **DesignTools** — degradados, sombras, escalas de tonos y comprobación de contraste WCAG.
- **TextTools** — vista previa de Markdown, contador de palabras, conversor de mayúsculas y generador de lorem.

Casi todo funciona en el navegador, así que tus archivos nunca salen de la pestaña. Solo el descargador y el convertidor usan un servidor, y sus archivos se borran a los 15 minutos. Pulsa ⌘K / Ctrl-K para buscar en todo el banco.

Hecho con Next.js 16, React 19, TypeScript y Tailwind CSS v4. [Código en GitHub](https://github.com/avyuktjs/Toolbox).
