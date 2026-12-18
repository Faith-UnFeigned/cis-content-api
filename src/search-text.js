// Shared by the index builder and the Worker.
export function tokenize(text) {
  return (String(text ?? "").normalize("NFKC").toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [])
    .map((word) => /^\d+$/.test(word) ? word.replace(/^0+(?=\d)/, "") : word);
}

export function shardName(word) {
  let hash = 2166136261;
  for (const byte of new TextEncoder().encode(word)) {
    hash = Math.imul(hash ^ byte, 16777619) >>> 0;
  }
  return (hash % 256).toString(16).padStart(2, "0");
}

export function lyricLines(hymn) {
  return (Array.isArray(hymn.lyrics) ? hymn.lyrics : [])
    .flatMap((section) => Array.isArray(section?.lines) ? section.lines : [])
    .filter((line) => typeof line === "string");
}

// The reserved prefix separates exact titles from searchable words.
export function exactTitleKey(text) {
  return "\0" + tokenize(text).join(" ");
}
