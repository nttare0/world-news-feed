/**
 * Stamp the service worker with the files Vite actually emitted.
 *
 * The worker precaches the app shell so it can boot offline. The bundle and
 * font filenames are content-hashed, so the list cannot be written by hand —
 * this walks the build output and substitutes the placeholder token.
 *
 * Run as part of `npm run build`, after `vite build`.
 */

import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const DIST = path.resolve("dist");
const SW = path.join(DIST, "sw.js");
const PLACEHOLDER = "__PRECACHE_ASSETS__";

/**
 * Font subsets beyond Latin are fetched on demand instead of precached.
 *
 * Inter ships Cyrillic, Greek and Vietnamese cuts; the reader who needs one is
 * on a network anyway, because the headlines are live. Precaching them all
 * would add roughly 150 kB to every install for glyphs most readers never
 * render. Each file keeps its own long cache header, so it is downloaded once
 * and never again.
 */
const ON_DEMAND_FONT = /-(cyrillic|cyrillic-ext|greek|greek-ext|vietnamese)-/;

/** Every emitted file worth precaching, as a site-absolute URL. */
async function collect(dir = DIST, prefix = "") {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      out.push(...(await collect(path.join(dir, entry.name), rel)));
      continue;
    }
    // The worker itself must never be precached, and neither must the map files.
    if (rel === "sw.js" || rel.endsWith(".map")) continue;
    if (!rel.startsWith("assets/")) continue;
    if (rel.endsWith(".woff2") && ON_DEMAND_FONT.test(rel)) continue;
    out.push(`/${rel}`);
  }
  return out;
}

const assets = (await collect()).sort();
const source = await readFile(SW, "utf8");

if (!source.includes(PLACEHOLDER)) {
  console.error(`✗ ${PLACEHOLDER} missing from dist/sw.js — was the worker copied?`);
  process.exit(1);
}

const stamped = source.replace(PLACEHOLDER, JSON.stringify(assets));
await writeFile(SW, stamped);

// A content hash of the worker tells the browser when to install an update; it
// is not used for cache-busting by the browser itself, but it makes the build
// output auditable and lets the checks assert the stamp is real.
const digest = createHash("sha256").update(stamped).digest("hex").slice(0, 12);

console.log(`✓ service worker stamped with ${assets.length} build assets (${digest})`);
for (const asset of assets) console.log(`    ${asset}`);
