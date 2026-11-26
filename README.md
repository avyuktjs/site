# Avyukt

The source for [vishaljadhav.me](https://vishaljadhav.me), built with Zola 0.23.6 and the local `Vishyline` theme.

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

## Search engines

The build already emits canonical URLs, hreflang alternates, Open Graph/Twitter cards, a sitemap, `robots.txt`, and schema.org `Person`/`WebSite`/`ProfilePage`/`BlogPosting`/`CreativeWork` data.

To finish Google Search Console setup:

1. Add `https://vishaljadhav.me/` as a **Domain** or **URL-prefix** property in Search Console.
2. Choose **HTML tag** verification and copy the `content` token.
3. Paste it into `extra.google_site_verification` in `config.toml`, then build and deploy.
4. In Search Console, open **Sitemaps** and submit `sitemap.xml`.
5. Open **URL Inspection** for `https://vishaljadhav.me/`, click **Request indexing**, and do the same for the main blog and project pages.

Bing Webmaster Tools can use `extra.bing_site_verification` the same way. Google may take days or weeks to refresh the title and snippet after a deploy; Search Console showing the old cached version is normal until it recrawls.
# site
