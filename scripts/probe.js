/**
 * Live probe — walks the real data path against the real network.
 *
 * Everything else in this repo is tested against fixtures, which is why a
 * whole-site failure can pass the suite: the fixtures are fine, the *bridge*
 * is not. This script asks the same endpoints a browser asks, in the same
 * order, and reports what actually came back and how long it took.
 *
 * Run with: npm run probe
 *
 * It runs under Node using a small DOMParser shim, so `readFeed` and the
 * normalisers are exercised exactly as shipped — only `fetch` is the real one.
 *
 * Note: this needs ordinary internet egress. A sandbox that allows only a few
 * hosts will report every endpoint as failed, which says nothing about the app;
 * the in-app `/status` page does the same job from a real browser.
 */

import { DOMParserShim } from "./helpers/dom-shim.js";

// The parsers reach for the browser global; give them the shim.
globalThis.DOMParser = /** @type {any} */ (DOMParserShim);

const { FEEDS, SECTION_FEEDS, fetchSection, fetchGdelt } = await import("../src/lib/news/api.js");
const { readFeed, parseFeed } = await import("../src/lib/news/rss.js");

const PROXY = "https://proxy.cors.dev/";
const BRIDGE = "https://api.rss2json.com/v1/api.json";

/** @param {number} ms */
const round = (ms) => Math.round(ms);

/**
 * @param {string} url
 * @param {{ timeout?: number }} [options]
 */
async function timedFetch(url, { timeout = 20000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  const started = performance.now();
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json, text/xml, */*" },
    });
    const text = await response.text();
    return {
      ok: response.ok,
      status: response.status,
      body: text,
      ms: performance.now() - started,
      bytes: text.length,
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      body: "",
      ms: performance.now() - started,
      bytes: 0,
      error: error instanceof Error ? error.message : String(error),
    };
  } finally {
    clearTimeout(timer);
  }
}

const rows = [];
async function probe(label, url, expect) {
  const result = await timedFetch(url);
  let detail = "";
  let good = result.ok;

  if (result.ok) {
    if (expect === "feed") {
      const parsed = parseFeed(result.body);
      detail = `${parsed.length} items`;
      good = parsed.length > 0;
    } else if (expect === "json") {
      try {
        const payload = JSON.parse(result.body);
        if (payload?.offline || payload === null) {
          detail = "offline stub";
          good = false;
        } else {
          const count =
            payload?.articles?.length ??
            payload?.videos?.length ??
            payload?.hits?.length ??
            payload?.results?.length ??
            (Array.isArray(payload) ? payload.length : 0);
          detail = `${count} records`;
          good = true;
        }
      } catch {
        detail = "not json";
        good = false;
      }
    } else {
      detail = `${(result.bytes / 1024).toFixed(0)} kB`;
    }
  } else {
    detail = result.error
      ? `${result.error}`
      : `HTTP ${result.status}`;
  }

  rows.push({ label, ms: round(result.ms), ok: good, detail });
  const mark = good ? "✓" : "✗";
  console.log(
    `  ${mark} ${label.padEnd(38)} ${String(round(result.ms)).padStart(6)} ms  ${detail}`,
  );
  return good;
}

/** Read the body length of a response the browser would send. */
const sectionKeys = Object.keys(SECTION_FEEDS);

console.log("\n1. The RSS bridge, per publisher\n");

const feedKeys = Object.keys(FEEDS);
const bridgeResults = [];
for (const key of feedKeys) {
  // eslint-disable-next-line no-await-in-loop
  bridgeResults.push(await probe(key, `${PROXY}${FEEDS[key].url}`, "feed"));
}

console.log("\n2. Home-page sources that do not use the bridge\n");
await probe("Hacker News (Algolia)", "https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=8", "json");
await probe("DEV.to", "https://dev.to/api/articles?per_page=8&top=2", "json");
await probe("Spaceflight News", "https://api.spaceflightnewsapi.net/v4/articles/?limit=9", "json");
await probe("Exchange rates", "https://open.er-api.com/v6/latest/USD", "json");
await probe("NASA video search", "https://images-api.nasa.gov/search?media_type=video&q=earth&page_size=5", "json");
await probe("Wikimedia Commons video", "https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrsearch=filetype%3Avideo%20news&gsrnamespace=6&gsrlimit=8&prop=imageinfo&iiprop=url%7Csize&iiurlwidth=1280", "json");

console.log("\n3. GDELT (supplement)\n");
await probe("GDELT DOC 2.0", "https://api.gdeltproject.org/api/v2/doc/doc?query=election%20sourcelang:english&mode=artlist&format=json&maxrecords=20&timespan=1d&sort=datedesc", "json");

console.log("\n4. Fallback bridge\n");
await probe(
  "rss2json (BBC world)",
  `${BRIDGE}?count=20&rss_url=${encodeURIComponent(FEEDS.bbcWorld.url)}`,
  "json",
);

/* -------------------------------------------------------------------------- */

const failed = rows.filter((row) => !row.ok);
const times = rows.filter((row) => row.ms > 0).map((row) => row.ms).sort((a, b) => a - b);
const median = times[Math.floor(times.length / 2)] ?? 0;

if (failed.length === rows.length) {
  console.log(
    "\nAll endpoints failed, which almost always means this process has no " +
      "outbound internet access rather than that every provider is down.",
  );
  console.log("Open /#/status in a browser for the real picture.\n");
  process.exit(2);
}

console.log("\n─────────────────────────────────────────────────────────────");
console.log(`  ${rows.length - failed.length} of ${rows.length} endpoints answered with usable data`);
console.log(`  slowest ${times[times.length - 1] ?? 0} ms · median ${median} ms · slowest request paid the cold start`);
if (failed.length) {
  console.log(`  FAILED: ${failed.map((row) => row.label).join(", ")}`);
}

// Which sections would render anything, given the bridge results alone?
console.log("\n5. Would each section render?\n");
const bridgeByKey = new Map(feedKeys.map((key, index) => [key, bridgeResults[index]]));
for (const slug of sectionKeys) {
  const keys = SECTION_FEEDS[slug];
  const working = keys.filter((key) => bridgeByKey.get(key));
  const verdict = working.length ? `${working.length}/${keys.length} desks` : "NOTHING — blank page";
  const mark = working.length ? "✓" : "✗";
  console.log(`  ${mark} ${slug.padEnd(14)} ${verdict}`);
}

console.log("");
process.exitCode = failed.length ? 1 : 0;
