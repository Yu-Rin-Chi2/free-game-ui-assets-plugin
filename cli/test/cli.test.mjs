import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const BIN = fileURLToPath(new URL("../dist/index.js", import.meta.url));
const SVG = '<svg xmlns="http://www.w3.org/2000/svg"/>';
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

let server;
let base;
let requests = [];
let flaky = 0; // number of upcoming /assets requests to fail with 503

function asset(name, overrides = {}) {
  return {
    name,
    asset_type: "icon",
    category: "item",
    svg_url: `${base}/cdn/${name}.svg`,
    png_url: `${base}/cdn/${name}.png`,
    tags: ["sword"],
    nine_slice: null,
    meta: null,
    created_at: "2026-01-01",
    ...overrides,
  };
}

before(async () => {
  server = createServer((req, res) => {
    const url = new URL(req.url, base);
    requests.push(url);
    const json = (status, body) => {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(body));
    };
    if (url.pathname === "/assets") {
      if (flaky > 0) {
        flaky--;
        res.writeHead(503);
        return res.end("unavailable");
      }
      const items = url.searchParams.get("q") === "zzz" ? [] : [asset("ic_item_sword_01")];
      return json(200, { total: items.length, page: 1, limit: 12, items });
    }
    if (url.pathname === "/assets/ic_item_sword_01") return json(200, asset("ic_item_sword_01"));
    if (url.pathname === "/assets/ns_fractal_01") {
      return json(200, asset("ns_fractal_01", { asset_type: "noise", svg_url: null }));
    }
    if (url.pathname.startsWith("/assets/")) return json(404, { error: "Not found" });
    if (url.pathname === "/meta/types") return json(200, { types: [{ asset_type: "icon", count: 1 }] });
    if (url.pathname === "/meta/categories") {
      return json(200, { categories: [{ asset_type: "icon", category: "item", count: 1 }] });
    }
    if (url.pathname.endsWith(".svg")) {
      res.writeHead(200, { "Content-Type": "image/svg+xml" });
      return res.end(SVG);
    }
    if (url.pathname.endsWith(".png")) {
      res.writeHead(200, { "Content-Type": "image/png" });
      return res.end(PNG);
    }
    res.writeHead(404);
    res.end();
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

function run(args) {
  requests = [];
  return new Promise((resolve) => {
    execFile(process.execPath, [BIN, ...args], { env: { ...process.env, FREEGAMEUI_API: base } }, (err, stdout, stderr) => {
      resolve({ code: err ? err.code : 0, stdout, stderr });
    });
  });
}

test("search passes query / type / color / limit through to the API", async () => {
  const r = await run(["search", "confirm", "--type", "button", "--color", "reds", "--limit", "5", "--json"]);
  assert.equal(r.code, 0);
  const p = requests[0].searchParams;
  assert.equal(p.get("q"), "confirm");
  assert.equal(p.get("type"), "button");
  assert.equal(p.get("color"), "reds");
  assert.equal(p.get("limit"), "5");
  const out = JSON.parse(r.stdout);
  assert.equal(out.returned, 1);
  assert.deepEqual(Object.keys(out.items[0]), ["name", "asset_type", "category", "tags", "svg_url", "png_url"]);
});

test("search with no results exits 1", async () => {
  const r = await run(["search", "zzz"]);
  assert.equal(r.code, 1);
});

test("invalid enum / limit values are usage errors (exit 2) and never hit the API", async () => {
  for (const args of [
    ["search", "x", "--type", "iconz"],
    ["search", "x", "--color", "red"],
    ["search", "x", "--limit", "99"],
    ["search", "--bogus"],
    ["nope"],
  ]) {
    const r = await run(args);
    assert.equal(r.code, 2, args.join(" "));
    assert.equal(requests.length, 0, args.join(" "));
  }
});

test("transient 5xx is retried once", async () => {
  flaky = 1;
  const r = await run(["search", "sword", "--json"]);
  assert.equal(r.code, 0);
  assert.equal(requests.length, 2);
});

test("persistent 5xx exits 3", async () => {
  flaky = 2;
  const r = await run(["search", "sword"]);
  assert.equal(r.code, 3);
});

test("get: found / not found", async () => {
  assert.equal((await run(["get", "ic_item_sword_01", "--json"])).code, 0);
  assert.equal((await run(["get", "missing_01"])).code, 1);
});

test("taxonomy", async () => {
  const r = await run(["taxonomy", "--json"]);
  assert.equal(r.code, 0);
  assert.equal(JSON.parse(r.stdout).types[0].asset_type, "icon");
});

test("download saves SVG, refuses to overwrite without --force", async () => {
  const dir = await mkdtemp(join(tmpdir(), "fgui-"));
  try {
    const r1 = await run(["download", "ic_item_sword_01", "--out", dir, "--json"]);
    assert.equal(r1.code, 0);
    const file = join(dir, "ic_item_sword_01.svg");
    assert.equal(await readFile(file, "utf8"), SVG);

    await writeFile(file, "mine");
    const r2 = await run(["download", "ic_item_sword_01", "--out", dir, "--json"]);
    assert.equal(r2.code, 0);
    assert.equal(JSON.parse(r2.stdout).skipped.length, 1);
    assert.equal(await readFile(file, "utf8"), "mine");

    const r3 = await run(["download", "ic_item_sword_01", "--out", dir, "--force"]);
    assert.equal(r3.code, 0);
    assert.equal(await readFile(file, "utf8"), SVG);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("download: noise (PNG-only) falls back to PNG; --format both saves both", async () => {
  const dir = await mkdtemp(join(tmpdir(), "fgui-"));
  try {
    assert.equal((await run(["download", "ns_fractal_01", "--out", dir])).code, 0);
    assert.deepEqual(await readFile(join(dir, "ns_fractal_01.png")), PNG);
    assert.equal(existsSync(join(dir, "ns_fractal_01.svg")), false);

    assert.equal((await run(["download", "ic_item_sword_01", "--out", dir, "--format", "both"])).code, 0);
    assert.ok(existsSync(join(dir, "ic_item_sword_01.svg")));
    assert.ok(existsSync(join(dir, "ic_item_sword_01.png")));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("download: unsafe names are rejected, missing assets exit 1", async () => {
  const dir = await mkdtemp(join(tmpdir(), "fgui-"));
  try {
    const r = await run(["download", "../evil", "missing_01", "--out", dir, "--json"]);
    assert.equal(r.code, 1);
    const out = JSON.parse(r.stdout);
    assert.deepEqual(out.errors.map((e) => e.kind), ["invalid", "not_found"]);
    assert.equal(requests.some((u) => u.pathname.includes("evil")), false);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
