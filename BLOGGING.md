# Writing a blog post

Each post is a folder, so its images can live beside its Markdown.

1. Copy `content/blog/post-template/` to a new slug, such as `content/blog/my-new-post/`.
2. Rename nothing inside it: keep the post as `index.md`.
3. Change the title, description, date, tags, and categories.
4. Remove `draft = true` when it is ready to publish.
5. Put images in that same folder and link them with normal Markdown:

   ```markdown
   ![A useful description](photo.jpg)
   ```

For a large image at the top of the post, add `cover.jpg` beside `index.md` and enable the `cover`, `cover_alt`, and optional `cover_caption` lines under `[extra]`.

Preview drafts with:

```sh
zola serve --drafts
```

Build the production site with:

```sh
zola build
```
