/**
 * Installability checks.
 *
 * A browser refuses to offer installation unless a specific set of conditions
 * hold. This script asserts them against the real build output, so a broken
 * manifest or an unstamped service worker fails here rather than silently
 * removing the install button in production.
 *
 * Run `npm run build` first — this reads `dist/`.
 */

import { readFile, stat } from "node:fs/promises";
import path from "node:path";

const DIST = path.resolve("dist");
const failures = [];
let passed = 0;

/** @param {string} name @param {() => void | Promise<void>} fn */
async function test(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`  ok   ${name}`);
  } catch (error) {
    failures.push(`${name}: ${error instanceof Error ? error.message : String(error)}`);
    console.log(`  FAIL ${name}`);
  }
}

/** @param {unknown} actual @param {unknown} expected @param {string} what */
function eq(actual, expected, what) {
  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  if (a !== b) throw new Error(`${what}: expected ${b}, got ${a}`);
}

/** @param {boolean} value @param {string} what */
function ok(value, what) {
  if (!value) throw new Error(what);
}

const manifest = JSON.parse(await readFile(path.join(DIST, "manifest.webmanifest"), "utf8"));
const html = await readFile(path.join(DIST, "index.html"), "utf8");
const sw = await readFile(path.join(DIST, "sw.js"), "utf8");

console.log("Manifest");

await test("the manifest parses and declares the identity fields a browser needs", () => {
  eq(manifest.name.length > 0, true, "name present");
  ok(manifest.short_name.length > 0 && manifest.short_name.length <= 12, "short_name is 12 chars or fewer");
  ok(manifest.description.length > 0, "description present");
  eq(manifest.start_url, "/", "start_url");
  eq(manifest.scope, "/", "scope");
  eq(manifest.lang, "en-GB", "lang");
  eq(manifest.dir, "ltr", "dir");
});

await test("display mode allows a standalone window", () => {
  ok(
    ["standalone", "fullscreen", "minimal-ui"].includes(manifest.display),
    `display is ${manifest.display}`,
  );
  ok(Array.isArray(manifest.display_override), "display_override present");
});

await test("colours are valid hex and match the page", () => {
  for (const key of ["background_color", "theme_color"]) {
    ok(/^#[0-9a-f]{6}$/i.test(manifest[key]), `${key} is a 6-digit hex`);
  }
  eq(manifest.background_color, "#fbfaf8", "background matches the paper tone");
  eq(manifest.theme_color, "#fbfaf8", "theme matches the light theme");
});

await test("there is a 192 and a 512 icon, both actually on disk", async () => {
  const sizes = manifest.icons.map((/** @type {any} */ icon) => icon.sizes);
  ok(sizes.includes("192x192"), "192x192 declared");
  ok(sizes.includes("512x512"), "512x512 declared");
  for (const icon of manifest.icons) {
    const file = path.join(DIST, icon.src.replace(/^\//, ""));
    const info = await stat(file);
    ok(info.size > 0, `${icon.src} exists`);
    ok(["image/png", "image/svg+xml"].includes(icon.type), `${icon.src} has a usable type`);
  }
});

await test("a maskable icon is provided so Android does not crop the mark", () => {
  const maskable = manifest.icons.filter((/** @type {any} */ icon) =>
    String(icon.purpose ?? "").includes("maskable"),
  );
  ok(maskable.length > 0, "maskable icon declared");
});

await test("every icon file is a real PNG at its declared size", async () => {
  for (const icon of manifest.icons) {
    if (icon.type !== "image/png") continue;
    const buffer = await readFile(path.join(DIST, icon.src.replace(/^\//, "")));
    ok(buffer.subarray(1, 4).toString() === "PNG", `${icon.src} is a PNG`);
    const width = buffer.readUInt32BE(16);
    const height = buffer.readUInt32BE(20);
    eq(`${width}x${height}`, icon.sizes, `${icon.src} dimensions`);
  }
});

await test("shortcuts point at real routes", () => {
  ok(manifest.shortcuts.length >= 2, "at least two shortcuts");
  for (const shortcut of manifest.shortcuts) {
    ok(shortcut.name.length > 0, "shortcut has a name");
    ok(shortcut.url.startsWith("/#/"), `${shortcut.name} uses the hash router`);
  }
});

console.log("Document");

await test("the document links the manifest and the touch icon", () => {
  ok(/rel="manifest"\s+href="\/manifest\.webmanifest"/.test(html), "manifest link");
  ok(/rel="apple-touch-icon"/.test(html), "apple-touch-icon link");
  ok(/name="theme-color"/.test(html), "theme-color meta");
  ok(/name="apple-mobile-web-app-capable"\s+content="yes"/.test(html), "iOS standalone flag");
});

console.log("Service worker");

await test("the worker is stamped with the hashed assets", () => {
  ok(!sw.includes("__BUILD_ASSETS__"), "placeholder replaced");
  const match = sw.match(/const PRECACHE = \[[\s\S]*?\];/);
  ok(match, "PRECACHE list present");
  ok(/\/assets\/index-[^"]+\.js/.test(match[0]), "entry bundle precached");
  ok(/\/assets\/index-[^"]+\.css/.test(match[0]), "stylesheet precached");
  ok(/\.woff2/.test(match[0]), "fonts precached");
});

await test("every precached file exists in the build", async () => {
  const match = sw.match(/const PRECACHE = \[([\s\S]*?)\];/);
  ok(match, "PRECACHE found");
  const entries = [...match[1].matchAll(/"([^"]+)"/g)].map((found) => found[1]);
  ok(entries.length >= 10, `saw ${entries.length} entries`);
  for (const entry of entries) {
    const file = entry === "/" ? "index.html" : entry.replace(/^\//, "");
    const info = await stat(path.join(DIST, file));
    ok(info.size > 0, `${entry} exists`);
  }
});

await test("the precache stays within budget", async () => {
  const block = sw.match(/const PRECACHE = \[([\s\S]*?)\];/);
  ok(block, "PRECACHE found");
  const entries = [...block[1].matchAll(/"([^"]+)"/g)].map((found) => found[1]);
  let bytes = 0;
  for (const entry of entries) {
    const file = entry === "/" ? "index.html" : entry.replace(/^\//, "");
    bytes += (await stat(path.join(DIST, file))).size;
  }
  // Everything here is transferred on first install. Above a megabyte the
  // install stops feeling free, so fail loudly rather than quietly growing.
  ok(bytes < 900_000, `precache is ${(bytes / 1024).toFixed(0)} kB, budget is 900 kB`);
});

await test("non-Latin font subsets are fetched on demand, not precached", () => {
  ok(!/cyrillic|greek|vietnamese/.test(sw.match(/const PRECACHE = \[([\s\S]*?)\];/)[1]), "no extra subsets in the precache");
  // ...but they are still cached the first time a reader's text needs them.
  ok(/caches\.open\(SHELL_CACHE\)[\s\S]*cache\.put/.test(sw), "network-first files are cached on use");
});

await test("the worker never caches live data", () => {
  ok(/site\.api\.espn\.com/.test(sw), "sports host listed as live");
  ok(/api\.openligadb\.de/.test(sw), "second sports host listed as live");
  ok(/network only/i.test(sw) || /Network only/i.test(sw), "policy documented");
  // The live branch must return before any cache lookup.
  const liveBranch = sw.indexOf("if (isLiveRequest(request.url))");
  const cacheOpen = sw.indexOf("caches.open(ASSET_CACHE)");
  ok(liveBranch > 0 && liveBranch < cacheOpen, "live requests bail out before the asset cache");
});

await test("a failed live request is re-thrown, never faked as a response", () => {
  // The worker used to catch every failure and return a synthetic 503 JSON
  // body. That made the scores page report "503" for what was usually a
  // blocked request, and hid the difference between offline and a real error.
  const branch = sw.slice(
    sw.indexOf("if (isLiveRequest(request.url))"),
    sw.indexOf("if (url.origin !== self.location.origin)"),
  );
  ok(branch.length > 0, "live branch found");
  ok(!/status:\s*503/.test(branch), "no synthetic 503 in the live branch");
  ok(!/new Response\(/.test(branch), "does not invent a response body");
  ok(/event\.respondWith\(fetch\(request\)\)/.test(branch), "passes the rejection through");
});

await test("the cache version was bumped, so installed clients update", () => {
  const version = sw.match(/const VERSION = "([^"]+)"/);
  ok(version, "VERSION present");
  ok(Number(version[1].replace(/^v/, "")) >= 2, `VERSION is ${version[1]}, expected v2 or later`);
});

await test("navigations fall back to the cached shell", () => {
  ok(/request\.mode === "navigate"/.test(sw), "navigate branch");
  ok(/cache\.match\("\/index\.html"\)/.test(sw), "index.html fallback");
});

await test("a new worker waits for the page instead of taking over", () => {
  const installBlock = sw.slice(sw.indexOf('addEventListener("install"'), sw.indexOf('addEventListener("activate"'));
  ok(!/skipWaiting\(\)/.test(installBlock), "install does not self-activate");
  ok(/SKIP_WAITING/.test(sw), "page can request activation");
});

await test("old caches are cleared on activate", () => {
  ok(/caches\.keys\(\)/.test(sw), "enumerates caches");
  ok(/caches\.delete/.test(sw), "deletes stale ones");
});

console.log("Deploy headers");

await test("sw.js and the manifest get the right caching and content type", async () => {
  const vercel = JSON.parse(await readFile(path.resolve("vercel.json"), "utf8"));
  const rule = (/** @type {string} */ source) =>
    vercel.headers.find((/** @type {any} */ entry) => entry.source === source);
  const swRule = rule("/sw.js");
  ok(swRule, "sw.js rule present");
  const swHeaders = Object.fromEntries(swRule.headers.map((/** @type {any} */ h) => [h.key, h.value]));
  ok(/max-age=0/.test(swHeaders["Cache-Control"]), "sw.js is revalidated, never long-cached");
  eq(swHeaders["Service-Worker-Allowed"], "/", "worker may control the whole origin");

  const manifestRule = rule("/manifest.webmanifest");
  ok(manifestRule, "manifest rule present");
  const manifestHeaders = Object.fromEntries(
    manifestRule.headers.map((/** @type {any} */ h) => [h.key, h.value]),
  );
  ok(
    manifestHeaders["Content-Type"].startsWith("application/manifest+json"),
    "manifest content type",
  );
});

/* -------------------------------------------------------------------------- */

console.log("");
if (failures.length) {
  console.error(`${failures.length} failed:\n${failures.map((line) => `  - ${line}`).join("\n")}`);
  process.exit(1);
}
console.log(`All ${passed} install checks passed.`);
