# Avyukt

The source for [vishy.dino.icu](https://vishy.dino.icu), built with Zola 0.23.6 and the local `Vishyline` theme.

## Run it

Install [Zola 0.23.6](https://www.getzola.org/documentation/getting-started/installation/), then run:

```sh
zola serve
```

The production build is:

```sh
zola check
zola build
```

Deploy the generated `public/` directory. The previous hand-built HTML version is preserved in `legacy-static/`; it is not part of the Zola build.

## Write posts

See [BLOGGING.md](BLOGGING.md). Posts are page bundles under `content/blog/<slug>/`, so normal Markdown images can sit next to `index.md`.

## Live services

- Last.fm uses the public read-only account configuration in `static/js/components.js`.
- Discord presence uses Lanyard. The Discord account must join <https://discord.gg/lanyard>; until then the site truthfully displays Offline.
- Nanolog is intentionally disabled and has no form or backend integration.
# site
