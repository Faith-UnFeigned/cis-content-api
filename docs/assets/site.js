const dialog = document.querySelector(".search-dialog");
const input = document.querySelector("#search-input");
const results = document.querySelector(".search-results");
let pages;
async function openSearch() {
  if (!dialog.open) dialog.showModal();
  input.focus();
  if (!pages) {
    try { pages = await (await fetch("assets/search.json")).json(); renderResults(); }
    catch { results.textContent = "Search is unavailable. Use the navigation to browse."; }
  }
}
document.querySelector(".search-button").addEventListener("click", openSearch);
document.addEventListener("keydown", (event) => {
  if ((event.key === "/" || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k")) && !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) {
    event.preventDefault(); openSearch();
  }
});
function renderResults() {
  results.replaceChildren();
  const query = input.value.trim().toLowerCase();
  if (!query || !pages) return;
  const matches = pages.filter((page) => `${page.title} ${page.description} ${page.text}`.toLowerCase().includes(query));
  if (!matches.length) { results.textContent = "No matching pages."; return; }
  for (const page of matches) {
    const link = document.createElement("a"); link.href = page.file; link.textContent = `${page.title} — ${page.description}`; results.append(link);
  }
}
input.addEventListener("input", renderResults);
const menu = document.querySelector(".menu-toggle");
menu.addEventListener("click", () => {
  const open = document.querySelector(".sidebar").classList.toggle("open");
  menu.setAttribute("aria-expanded", String(open));
});
