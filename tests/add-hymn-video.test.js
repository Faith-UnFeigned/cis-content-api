import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { addHymnVideo, extractYouTubeId } from "../scripts/add-hymn-video.mjs";

const execFileAsync = promisify(execFile);
const scriptPath = fileURLToPath(new URL("../scripts/add-hymn-video.mjs", import.meta.url));
const id = "Abcdef_1234";

test("extracts IDs from supported YouTube URL formats and trims outer whitespace", () => {
  assert.equal(extractYouTubeId(`https://youtu.be/${id}?feature=shared`), id);
  assert.equal(extractYouTubeId(`https://www.youtube.com/watch?v=${id}&list=playlist`), id);
  assert.equal(extractYouTubeId(`https://youtube.com/watch?v=${id}`), id);
  assert.equal(extractYouTubeId(`  https://youtu.be/${id}  `), id);
});

test("rejects malformed and unsupported YouTube URLs", () => {
  for (const value of [
    "",
    "   ",
    "not a url",
    `http://youtu.be/${id}`,
    `https://m.youtube.com/watch?v=${id}`,
    `https://youtube.com/shorts/${id}`,
    `https://youtube.com/embed/${id}`,
    `https://youtube.com/watch?v=${id}&v=OtherId1234`,
    `https://youtube.com.evil.test/watch?v=${id}`,
    `https://user:pass@youtu.be/${id}`,
    `https://youtu.be:8443/${id}`,
    `https://youtu.be/${id} extra`,
    `https://youtu.be/${id}\nextra`,
    "https://youtu.be/short",
    `https://youtu.be/${id}/extra`,
  ]) {
    assert.throws(() => extractYouTubeId(value), `expected ${JSON.stringify(value)} to be rejected`);
  }
});

async function fixture(t) {
  const publicRoot = await mkdtemp(path.join(os.tmpdir(), "cis-video-"));
  t.after(() => rm(publicRoot, { recursive: true, force: true }));
  await writeFile(path.join(publicRoot, "index.json"), JSON.stringify([{ key: "english" }]));
  const catalogDirectory = path.join(publicRoot, "english");
  const hymnDirectory = path.join(catalogDirectory, "1");
  await mkdir(hymnDirectory, { recursive: true });
  await writeFile(
    path.join(catalogDirectory, "index.json"),
    JSON.stringify([{ index: "001", number: 1, title: "Test hymn" }]),
  );
  await writeFile(path.join(hymnDirectory, "content.json"), JSON.stringify({ number: 1, title: "Test hymn" }));
  return { publicRoot, catalogDirectory, hymnDirectory };
}

test("adds a canonical video, preserves optional existing titles, and trims inputs", async (t) => {
  const { publicRoot, hymnDirectory } = await fixture(t);
  await writeFile(path.join(hymnDirectory, "videos.json"), JSON.stringify([
    { youtubeId: "Zyxwvu_9876", url: "https://youtu.be/Zyxwvu_9876", title: "Choir arrangement" },
  ]));

  const result = await addHymnVideo({
    publicRoot,
    catalog: " english ",
    number: " 1 ",
    url: ` https://www.youtube.com/watch?v=${id}&list=abc `,
  });
  const videos = JSON.parse(await readFile(path.join(hymnDirectory, "videos.json"), "utf8"));
  assert.equal(result.catalog, "english");
  assert.equal(result.number, "1");
  assert.equal(result.youtubeId, id);
  assert.equal(result.submittedUrl, `https://www.youtube.com/watch?v=${id}&list=abc`);
  assert.deepEqual(videos, [
    { youtubeId: "Zyxwvu_9876", url: "https://youtu.be/Zyxwvu_9876", title: "Choir arrangement" },
    { youtubeId: id, url: `https://youtu.be/${id}` },
  ]);
});

test("creates a video file for an existing hymn with no videos", async (t) => {
  const { publicRoot, hymnDirectory } = await fixture(t);
  await addHymnVideo({ publicRoot, catalog: "english", number: "1", url: `https://youtu.be/${id}` });
  assert.deepEqual(JSON.parse(await readFile(path.join(hymnDirectory, "videos.json"), "utf8")), [
    { youtubeId: id, url: `https://youtu.be/${id}` },
  ]);
});

test("rejects unknown catalogs, hymns, invalid hymn numbers, and duplicate video IDs", async (t) => {
  const { publicRoot, catalogDirectory } = await fixture(t);
  await assert.rejects(addHymnVideo({ publicRoot, catalog: "unknown", number: "1", url: `https://youtu.be/${id}` }), /Unknown catalog/);
  await assert.rejects(addHymnVideo({ publicRoot, catalog: "english", number: "2", url: `https://youtu.be/${id}` }), /does not exist/);
  for (const invalidNumber of ["0", "01", "001", "-1", "1.5", "1a", ""]) {
    await assert.rejects(
      addHymnVideo({ publicRoot, catalog: "english", number: invalidNumber, url: `https://youtu.be/${id}` }),
      /positive integer without leading zeros/,
    );
  }

  await addHymnVideo({ publicRoot, catalog: "english", number: "1", url: `https://youtu.be/${id}` });
  await assert.rejects(addHymnVideo({ publicRoot, catalog: "english", number: "1", url: `https://youtube.com/watch?v=${id}` }), /already listed/);

  await writeFile(path.join(catalogDirectory, "index.json"), JSON.stringify([]));
  await assert.rejects(
    addHymnVideo({ publicRoot, catalog: "english", number: "1", url: "https://youtu.be/OtherId_123" }),
    /does not exist/,
  );
});

test("CLI writes normalized workflow outputs to GITHUB_OUTPUT", async (t) => {
  const { publicRoot } = await fixture(t);
  const outputPath = path.join(publicRoot, "github-output.txt");
  await execFileAsync(process.execPath, [scriptPath], {
    env: {
      ...process.env,
      PUBLIC_ROOT: publicRoot,
      GITHUB_OUTPUT: outputPath,
      VIDEO_CATALOG: " english ",
      HYMN_NUMBER: " 1 ",
      YOUTUBE_URL: ` https://www.youtube.com/watch?v=${id}&feature=share `,
    },
  });

  const output = await readFile(outputPath, "utf8");
  assert.equal(
    output,
    [
      "catalog=english",
      "number=1",
      `youtube_id=${id}`,
      `submitted_url=https://www.youtube.com/watch?v=${id}&feature=share`,
      "",
    ].join("\n"),
  );
});
