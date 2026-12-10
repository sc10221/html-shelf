#!/usr/bin/env node
// Builds _site/ from pages/: copies every page folder and writes a gallery index.html.
// Usage: node scripts/build.mjs [--serve] [--port 8080]
import { readdir, readFile, writeFile, cp, rm, mkdir, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { execFileSync } from "node:child_process";
import { join, extname, dirname, resolve, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pagesDir = join(root, "pages");
const outDir = join(root, "_site");

const decode = (s) =>
  s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function readMeta(html) {
  const meta = {};
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const name = tag.match(/\bname\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase();
    const content = tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    if (name && content) meta[name] = decode(content[1] ?? content[2]).trim();
  }
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  meta.title = title ? decode(title).replace(/\s+/g, " ").trim() : "";
  return meta;
}

function gitAddedDate(slug) {
  try {
    const out = execFileSync("git", ["log", "--diff-filter=A", "--format=%as", "--", `pages/${slug}`], {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    return out.trim().split("\n").pop() ?? "";
  } catch {
    return "";
  }
}

async function collectPages() {
  const entries = await readdir(pagesDir, { withFileTypes: true }).catch(() => []);
  const pages = [];
  for (const entry of entries) {
    // Folders starting with "_" or "." are drafts and stay out of the site.
    if (!entry.isDirectory() || /^[_.]/.test(entry.name)) continue;
    const file = join(pagesDir, entry.name, "index.html");
    const html = await readFile(file, "utf8").catch(() => null);
    if (html === null) {
      console.warn(`skip pages/${entry.name}: no index.html`);
      continue;
    }
    const meta = readMeta(html);
    pages.push({
      slug: entry.name,
      title: meta.title || entry.name,
      description: meta.description ?? "",
      tags: (meta.keywords ?? "").split(",").map((t) => t.trim().toLowerCase()).filter(Boolean),
      date: meta.date || gitAddedDate(entry.name),
    });
  }
  pages.sort((a, b) => (b.date || "").localeCompare(a.date || "") || a.title.localeCompare(b.title));
  return pages;
}

function galleryHtml(pages) {
  const allTags = [...new Set(pages.flatMap((p) => p.tags))].sort();
  const cards = pages
    .map(
      (p) => `      <li class="card" data-search="${esc([p.title, p.description, ...p.tags].join(" ").toLowerCase())}" data-tags="${esc(p.tags.join(","))}">
        <a href="pages/${esc(p.slug)}/">
          <span class="title">${esc(p.title)}</span>
          ${p.description ? `<span class="desc">${esc(p.description)}</span>` : ""}
        </a>
        <div class="meta">${p.date ? `<time>${esc(p.date)}</time>` : ""}${p.tags
          .map((t) => `<button type="button" class="tag" data-tag="${esc(t)}">${esc(t)}</button>`)
          .join("")}</div>
      </li>`
    )
    .join("\n");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>HTML shelf</title>
<meta name="description" content="A shelf of self-contained HTML pages.">
<style>
  :root {
    --bg: #fafaf9; --fg: #1c1917; --muted: #78716c; --card: #ffffff; --line: #e7e5e4; --accent: #2563eb;
    color-scheme: light dark;
  }
  @media (prefers-color-scheme: dark) {
    :root { --bg: #0c0a09; --fg: #f5f5f4; --muted: #a8a29e; --card: #1c1917; --line: #292524; --accent: #60a5fa; }
  }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--fg); font: 16px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; }
  main { max-width: 860px; margin: 0 auto; padding: 32px 16px 64px; }
  h1 { font-size: 1.6rem; margin: 0 0 4px; }
  .sub { color: var(--muted); margin: 0 0 24px; }
  input[type=search] { width: 100%; padding: 10px 12px; font: inherit; color: inherit; background: var(--card); border: 1px solid var(--line); border-radius: 8px; }
  .filters { display: flex; flex-wrap: wrap; gap: 6px; margin: 12px 0 20px; }
  ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 12px; }
  .card { background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 14px 16px; }
  .card a { color: inherit; text-decoration: none; display: block; }
  .card a:hover .title { color: var(--accent); }
  .title { display: block; font-weight: 600; }
  .desc { display: block; color: var(--muted); margin-top: 2px; }
  .meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 8px; font-size: .85rem; color: var(--muted); }
  .meta time { margin-right: 4px; }
  .tag { font: inherit; font-size: .8rem; color: var(--muted); background: transparent; border: 1px solid var(--line); border-radius: 999px; padding: 1px 9px; cursor: pointer; }
  .tag[aria-pressed=true] { color: var(--bg); background: var(--fg); border-color: var(--fg); }
  .empty { color: var(--muted); }
  [hidden] { display: none !important; }
</style>
</head>
<body>
<main>
  <h1>HTML shelf</h1>
  <p class="sub">${pages.length} page${pages.length === 1 ? "" : "s"}. Each one is a single HTML file you can open, link, or download.</p>
${
  pages.length
    ? `  <input type="search" id="q" placeholder="Search titles, descriptions, tags" aria-label="Search pages">
  <div class="filters">${allTags.map((t) => `<button type="button" class="tag" data-tag="${esc(t)}">${esc(t)}</button>`).join("")}</div>
  <ul id="list">
${cards}
  </ul>
  <p class="empty" id="none" hidden>No pages match.</p>`
    : `  <p class="empty">No pages yet. Add one with <code>node scripts/new.mjs my-page "My page"</code>.</p>`
}
</main>
<script>
  const q = document.getElementById("q");
  const cards = [...document.querySelectorAll(".card")];
  let tag = new URLSearchParams(location.search).get("tag") || "";
  function apply() {
    const words = (q?.value || "").toLowerCase().split(/\\s+/).filter(Boolean);
    let shown = 0;
    for (const c of cards) {
      const ok = words.every((w) => c.dataset.search.includes(w)) && (!tag || c.dataset.tags.split(",").includes(tag));
      c.hidden = !ok;
      if (ok) shown++;
    }
    document.querySelectorAll(".tag").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tag === tag)));
    const none = document.getElementById("none");
    if (none) none.hidden = shown > 0 || !cards.length;
  }
  q?.addEventListener("input", apply);
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".tag");
    if (!b) return;
    tag = tag === b.dataset.tag ? "" : b.dataset.tag;
    history.replaceState(null, "", tag ? "?tag=" + encodeURIComponent(tag) : location.pathname);
    apply();
  });
  apply();
</script>
</body>
</html>
`;
}

const types = {
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".gif": "image/gif", ".webp": "image/webp", ".mp4": "video/mp4", ".webm": "video/webm", ".woff2": "font/woff2",
};

function serve(port) {
  createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname));
    let file = join(outDir, path);
    if (!file.startsWith(outDir)) return res.writeHead(403).end();
    try {
      if ((await stat(file)).isDirectory()) {
        if (!path.endsWith(sep) && !path.endsWith("/")) return res.writeHead(301, { Location: req.url + "/" }).end();
        file = join(file, "index.html");
      }
      res.writeHead(200, { "Content-Type": types[extname(file).toLowerCase()] ?? "application/octet-stream" });
      res.end(await readFile(file));
    } catch {
      res.writeHead(404).end("Not found");
    }
  }).listen(port, () => console.log(`Serving _site at http://localhost:${port}/`));
}

const pages = await collectPages();
await rm(outDir, { recursive: true, force: true });
await mkdir(join(outDir, "pages"), { recursive: true });
for (const p of pages) await cp(join(pagesDir, p.slug), join(outDir, "pages", p.slug), { recursive: true });
await writeFile(join(outDir, "index.html"), galleryHtml(pages));
await writeFile(join(outDir, "pages.json"), JSON.stringify(pages, null, 2));
console.log(`Built _site with ${pages.length} page(s).`);

if (process.argv.includes("--serve")) {
  const i = process.argv.indexOf("--port");
  serve(i > -1 ? Number(process.argv[i + 1]) : 8080);
}
