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
