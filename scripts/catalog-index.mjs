import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Publish only the metadata needed by API clients, preserving source order.
export function createCatalogIndex(languages) {
  if (!Array.isArray(languages) || languages.length === 0) {
    throw new Error("Catalog metadata must be a non-empty array");
  }

  const keys = new Set();
  return languages.map((catalog, index) => {
    if (!catalog || typeof catalog !== "object" || Array.isArray(catalog)) {
      throw new Error(`Catalog [${index}] must be an object`);
    }
    const { key, title, language } = catalog;
    if (typeof key !== "string" || !/^[a-z0-9-]+$/.test(key)) {
      throw new Error(`Catalog [${index}] must have a valid key`);
    }
    if (keys.has(key)) throw new Error(`Duplicate catalog key: ${key}`);
    if (typeof title !== "string" || !title.trim()) {
      throw new Error(`Catalog ${key} must have a title`);
    }
    if (typeof language !== "string" || !language.trim()) {
      throw new Error(`Catalog ${key} must have a language`);
    }
    keys.add(key);
    const result = { key, title, language };
    if (catalog.refrain_label !== undefined) {
      if (typeof catalog.refrain_label !== "string" || !catalog.refrain_label.trim()) {
        throw new Error(`Catalog ${key} must have a non-empty refrain_label`);
      }
      result.refrain_label = catalog.refrain_label;
    }
    return result;
  });
}

export async function addHymnCounts(catalogs, contentRoot) {
  return Promise.all(catalogs.map(async (catalog) => {
    const file = join(contentRoot, catalog.key, "index.json");
    const hymns = JSON.parse(await readFile(file, "utf8"));
    if (!Array.isArray(hymns)) {
      throw new Error(`${catalog.key}/index.json must be a hymn array`);
    }
    return { ...catalog, count: hymns.length };
  }));
}

// Source paths are relative to the v2 directory and remain private to the sync.
export function createSourceMap(catalogs) {
  return new Map(catalogs.map(({ key, source }) => {
    if (typeof source !== "string" || !source.endsWith(".json") ||
        source.includes("\\") || source.split("/").some((part) => !part || part === "." || part === "..")) {
      throw new Error(`Catalog ${key} must have a relative JSON source path`);
    }
    return [key, source.normalize("NFC")];
  }));
}
