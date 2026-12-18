import { readFile } from "node:fs/promises";
import path from "node:path";

const sourceRoot = path.resolve(process.env.HYMNALS_SOURCE_DIR ?? "../cis-hymnals/v2");
const catalogs = JSON.parse(await readFile(path.join(sourceRoot, "config.json"), "utf8"));
const validKeys = new Set(catalogs.map(({ key }) => key));
const requested = (process.env.SYNC_CATALOGS ?? "").trim();
const changedFiles = process.env.CHANGED_SOURCE_FILES_JSON
  ? JSON.parse(process.env.CHANGED_SOURCE_FILES_JSON)
  : [];

if (requested && requested !== "all") {
  const keys = requested.split(",").map((key) => key.trim()).filter(Boolean);
  const unknown = keys.filter((key) => !validKeys.has(key));
  if (unknown.length) {
    console.error(`Unknown catalog key(s): ${unknown.join(", ")}`);
    console.error(`Valid keys: all, ${[...validKeys].join(", ")}`);
    process.exit(1);
  }
  if (new Set(keys).size !== keys.length) {
    console.error("Catalog keys must not be repeated.");
    process.exit(1);
  }
}

if (!requested && changedFiles.some((file) => !file.startsWith("v2/") || !file.endsWith(".json"))) {
  console.error("Automatic sync received an invalid source file path.");
  process.exit(1);
}
console.log(requested ? `Validated sync selection: ${requested}` : `Validated ${changedFiles.length} changed source file(s).`);
