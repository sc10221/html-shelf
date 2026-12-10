# HTML shelf

Public repository of self-contained HTML pages, published by GitHub Pages at
https://sc10221.github.io/html-shelf/. Read `README.md` for the layout.

## Making a page

- Run `node scripts/new.mjs <slug> "<Title>"`, then replace the body. Slugs use
  lowercase letters, digits, and hyphens.
- Keep each page in one `index.html`. Put images or data files in the same folder
  and reference them with relative paths.
- Fill in `<title>`, `description`, `keywords`, and `date` in the `<head>`. The
  gallery reads them.
- Keep the "All pages" link at the top of the body.
- Inline CSS and JS. Load external scripts only from a pinned CDN version, such as
  `https://cdn.jsdelivr.net/npm/chart.js@4.4.1`.
- Support light and dark mode with `prefers-color-scheme`, and keep the layout
  usable at 375px width with no horizontal scroll.
- Run `node scripts/build.mjs` before committing to confirm the page appears.

## Privacy

The repository and site are public. Never commit personal details, client names,
invoices, credentials, private chat content, or internal studio information.
Ask the user before publishing anything that came from a private source.

## Git

Commit and push only when the user asks. Pushing to `main` deploys the site.
