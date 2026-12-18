import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const pages = JSON.parse(await readFile("docs/navigation.json", "utf8"));
const output = path.resolve("_site");
const escape = (value) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const groups = [...new Set(pages.map((page) => page.group))];
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp("docs/assets", path.join(output, "assets"), { recursive: true });
const search = [];
for (const page of pages) {
  const body = await readFile(`docs/pages/${page.file}.html`, "utf8");
  const headings = [...body.matchAll(/<h2 id="([^"]+)">([^<]+)<\/h2>/g)].map((match) => ({ id: match[1], title: match[2] }));
  const nav = groups.map((group) => `<div class="nav-group"><div class="nav-label">${escape(group)}</div>${pages.filter((item) => item.group === group).map((item) => `<a ${item.file === page.file ? 'aria-current="page"' : ""} href="${item.file}.html">${escape(item.title)}</a>`).join("")}</div>`).join("");
  const toc = headings.map((heading) => `<a href="#${heading.id}">${escape(heading.title)}</a>`).join("");
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="description" content="${escape(page.description)}"><title>${escape(page.title)} · Christ In Song API</title><link rel="stylesheet" href="assets/site.css"><script src="assets/site.js" defer></script></head>
<body><a class="skip" href="#main">Skip to content</a><header class="topbar"><button class="menu-toggle" aria-label="Toggle navigation" aria-expanded="false">☰</button><a class="brand" href="index.html"><span class="brand-icon" aria-hidden="true">♫</span><span>Christ In Song <small>Content API</small></span></a><div class="top-actions"><button class="search-button" type="button">⌕ <span>Search docs</span><kbd>/</kbd></button><a class="repo-link" href="https://github.com/Faith-UnFeigned/cis-content-api">GitHub ↗</a></div></header>
<div class="layout"><aside class="sidebar" aria-label="Documentation navigation">${nav}</aside><main id="main"><div class="breadcrumb">Documentation <span>›</span> ${escape(page.title)}</div><article>${body}</article><footer>Christ In Song · Content API</footer></main><aside class="toc" aria-label="On this page">${toc ? `<div class="nav-label">On this page</div>${toc}` : ""}</aside></div>
<dialog class="search-dialog"><form method="dialog"><label for="search-input">Search documentation</label><button class="close" aria-label="Close search">×</button></form><input id="search-input" type="search" placeholder="Search endpoints, formats, sync…" autocomplete="off"><div class="search-results" aria-live="polite"></div></dialog></body></html>`;
  await writeFile(path.join(output, `${page.file}.html`), html);
  search.push({ title: page.title, file: `${page.file}.html`, description: page.description, text: body.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() });
}
await writeFile(path.join(output, "assets/search.json"), JSON.stringify(search));
console.log(`Built ${pages.length} documentation pages in _site/.`);
