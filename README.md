# HTML shelf

A public collection of self-contained HTML pages. Each page lives in its own folder. GitHub Pages publishes every push to `main`, and the home page lists all pages with search and tag filters.

Site: https://sc10221.github.io/html-shelf/

## Layout

```
pages/<slug>/index.html   one page per folder, with any images or data next to it
templates/page.html       starting point for new pages
scripts/new.mjs           creates a page folder from the template
scripts/build.mjs         builds _site/ with the gallery and pages.json
```

Folders that start with `_` are drafts. The build skips them.

## Add a page

```sh
node scripts/new.mjs solar-panel-math "Solar panel math"
# edit pages/solar-panel-math/index.html, or drop in a generated file
node scripts/build.mjs --serve        # preview at http://localhost:8080/
git add pages/solar-panel-math && git commit -m "Add solar panel math" && git push
```

You can also skip the script. Create `pages/<slug>/index.html` by hand and push it.

The gallery reads four tags from each page's `<head>`:

| Tag | Used for |
| --- | --- |
| `<title>` | Card title |
| `<meta name="description">` | Card subtitle |
| `<meta name="keywords">` | Comma-separated tags for filtering |
| `<meta name="date">` | Sort order, as `YYYY-MM-DD`. Without it, the build uses the date git first saw the folder. |

## Share a page

Every page has a stable URL:

```
https://sc10221.github.io/html-shelf/pages/<slug>/
```

Link a filtered gallery with `?tag=<tag>`. The build also writes `pages.json`, a machine-readable list of every page.

The repository is public. Everything you push is visible to anyone, including the git history after you delete a file.
