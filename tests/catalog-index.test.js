import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addHymnCounts, createCatalogIndex, createSourceMap } from "../scripts/catalog-index.mjs";

test("catalog index exposes public metadata in source order", () => {
  assert.deepEqual(createCatalogIndex([
    { key: "shona", title: "Kristu MuNzwiyo", language: "Shona", refrain_label: "Chorus" },
    { key: "sdah", title: "SDA Hymnal", language: "English" },
  ]), [
    { key: "shona", title: "Kristu MuNzwiyo", language: "Shona", refrain_label: "Chorus" },
    { key: "sdah", title: "SDA Hymnal", language: "English" },
  ]);
});

test("catalog index rejects duplicate keys and missing metadata", () => {
  const catalog = { key: "shona", title: "Hymnal", language: "Shona" };
  assert.throws(() => createCatalogIndex([{ ...catalog, refrain_label: "" }]), /refrain_label/);
  assert.throws(() => createCatalogIndex([catalog, catalog]), /Duplicate catalog key/);
  assert.throws(() => createCatalogIndex([{ ...catalog, language: "" }]), /language/);
  assert.throws(() => createCatalogIndex([{ ...catalog, key: "../shona" }]), /valid key/);
});

test("counts are calculated from each hymn index", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "cis-catalog-counts-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, "shona"));
  await mkdir(join(root, "sdah"));
  await writeFile(join(root, "shona", "index.json"), JSON.stringify([{ number: 1 }, { number: 9 }]));
  await writeFile(join(root, "sdah", "index.json"), "[]");
  const catalogs = createCatalogIndex([
    { key: "shona", title: "Shona", language: "Shona" },
    { key: "sdah", title: "SDA Hymnal", language: "English" },
  ]);
  const result = await addHymnCounts(catalogs, root);
  assert.deepEqual(result.map(({ count }) => count), [2, 0]);
  await writeFile(join(root, "sdah", "index.json"), "{}");
  await assert.rejects(addHymnCounts(catalogs, root), /must be a hymn array/);
});

test("source paths come from catalog metadata", () => {
  assert.deepEqual([...createSourceMap([
    { key: "sdah", source: "english/sdah.json" },
    { key: "xhosa", source: "isiXhosa/xhosa.json" },
  ])], [["sdah", "english/sdah.json"], ["xhosa", "isiXhosa/xhosa.json"]]);
  for (const source of [undefined, "", "../file.json", "/file.json", "file.txt"]) {
    assert.throws(() => createSourceMap([{ key: "test", source }]), /relative JSON source path/);
  }
});
