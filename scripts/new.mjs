#!/usr/bin/env node
// Creates pages/<slug>/index.html from templates/page.html.
// Usage: node scripts/new.mjs <slug> "Page title"
import { readFile, writeFile, mkdir, access } from "node:fs/promises";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const [slug, ...titleWords] = process.argv.slice(2);

if (!slug || !/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
  console.error('Usage: node scripts/new.mjs <slug> "Page title"\nThe slug uses lowercase letters, digits, and hyphens.');
  process.exit(1);
}

const dir = join(root, "pages", slug);
if (await access(dir).then(() => true, () => false)) {
  console.error(`pages/${slug} already exists.`);
  process.exit(1);
}

const title = titleWords.join(" ") || slug.replace(/-/g, " ");
const today = new Date().toLocaleDateString("en-CA"); // local date as YYYY-MM-DD
const html = (await readFile(join(root, "templates", "page.html"), "utf8"))
  .replaceAll("{{title}}", title.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"))
  .replaceAll("{{date}}", today);

await mkdir(dir, { recursive: true });
await writeFile(join(dir, "index.html"), html);
console.log(`Created pages/${slug}/index.html`);
