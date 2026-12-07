/**
 * Bridge tests — no network.
 *
 * The section pages failed while the front page worked, and the reason was in
 * this file's subject: one bridge, a 14 s timeout, and no way to tell a dead
 * bridge from a quiet desk. These tests pin down the replacement:
 *
 *   1. The first bridge tried is the one expected.
 *   2. A silent bridge is hedged: a second starts without waiting for a timeout.
 *   3. The fastest good answer wins, even if a slower one started first.
 *   4. A failing bridge is benched, so it stops costing every later request.
 *   5. A dead bridge produces an error that names it.
 *   6. A real but empty feed is a success, not a failure to fail over from.
 *
 * Run with: npm run test:bridges
 */

import { DOMParserShim } from "./helpers/dom-shim.js";

globalThis.DOMParser = /** @type {any} */ (DOMParserShim);

const RSS = `<?xml version="1.0"?><rss version="2.0"><channel><title>T</title>
<item><title>One</title><link>https://example.com/1</link><pubDate>Mon, 07 Dec 2026 10:00:00 GMT</pubDate></item>
<item><title>Two</title><link>https://example.com/2</link><pubDate>Mon, 07 Dec 2026 09:00:00 GMT</pubDate></item>
</channel></rss>`;

let passed = 0;
/** @type {string[]} */
const failures = [];

/** @param {string} name @param {() => Promise<void> | void} fn */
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
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${what}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

/** @param {boolean} value @param {string} what */
function ok(value, what) {
  if (!value) throw new Error(what);
}

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Install a fake global fetch and return a log of what was requested.
 * @param {(url: string) => Promise<{ status?: number, body?: string } | "hang">} handler
 */
function mockFetch(handler) {
  /** @type {string[]} */
  const calls = [];
  globalThis.fetch = /** @type {any} */ (
    async (url) => {
      calls.push(String(url));
      const result = await handler(String(url));
      if (result === "hang") {
        // Never resolves and never rejects: the worst case a bridge can present.
        return new Promise(() => {});
      }
      return new Response(result.body ?? "", { status: result.status ?? 200 });
    }
  );
  return calls;
}

/** A fresh module per test, so bridge health does not leak between cases. */
async function freshRss() {
  const path = `../src/lib/news/rss.js?t=${Math.random()}`;
  return import(path);
}

/* -------------------------------------------------------------------------- */

console.log("Escalation and hedging");

await test("the reader gets items from the first bridge that answers", async () => {
  mockFetch(() => ({ body: RSS }));
  const { readFeed } = await freshRss();
  const items = await readFeed("https://example.com/feed.xml");
  eq(items.length, 2, "two items");
  eq(items[0].title, "One", "first title");
});

await test("a bridge that 500s is skipped for the next one", async () => {
  const calls = mockFetch((url) =>
    url.includes("cors.dev") ? { status: 500, body: "upstream exploded" } : { body: RSS },
  );
  const { readFeed } = await freshRss();
  const items = await readFeed("https://example.com/a.xml");
  eq(items.length, 2, "fell through to a working bridge");
  ok(
    calls.some((url) => url.includes("allorigins")),
    "the second bridge was used",
  );
});

await test("a hung bridge is hedged: the next one starts without waiting for a timeout", async () => {
  const calls = mockFetch((url) => (url.includes("cors.dev") ? "hang" : { body: RSS }));
  const { readFeed } = await freshRss();
  const started = Date.now();
  const items = await readFeed("https://example.com/hang.xml");
  const elapsed = Date.now() - started;

  eq(items.length, 2, "still got items");
  ok(
    calls.length >= 2,
    `a second bridge was started while the first hung (saw ${calls.length})`,
  );
  // The hedge fires at 2.5 s; a single-attempt timeout is 9 s. Be generous but
  // well under the old serial path.
  ok(elapsed < 6000, `answered in ${elapsed} ms, expected under 6 s`);
});

await test("the fastest answer wins, not the first one started", async () => {
  mockFetch((url) =>
    url.includes("cors.dev")
      ? sleep(3000).then(() => ({ body: RSS }))
      : { body: RSS },
  );
  const { readFeed } = await freshRss();
  const started = Date.now();
  const items = await readFeed("https://example.com/race.xml");
  const elapsed = Date.now() - started;
  eq(items.length, 2, "got items");
  // The slow bridge would land at 3 s; the hedge starts the fast one at 2.5 s.
  // Winning therefore means finishing well before the slow answer arrives.
  ok(elapsed < 3000, `won the race in ${elapsed} ms, slow answer would be 3000 ms`);
});

console.log("Health and failure reporting");

await test("a repeatedly failing bridge is benched and stops being tried", async () => {
  const calls = mockFetch((url) =>
    url.includes("cors.dev") ? { status: 503, body: "" } : { body: RSS },
  );
  const { readFeed, bridgeHealth } = await freshRss();

  await readFeed("https://example.com/one.xml");
  await readFeed("https://example.com/two.xml");

  const health = bridgeHealth();
  const corsDev = health.find((entry) => entry.id === "cors.dev");
  ok(corsDev.benched, "the failing bridge is benched");
  ok(corsDev.bad >= 2, `saw ${corsDev.bad} failures`);

  const before = calls.filter((url) => url.includes("cors.dev")).length;
  await readFeed("https://example.com/three.xml");
  const after = calls.filter((url) => url.includes("cors.dev")).length;
  eq(after, before, "a benched bridge is not called again");
});

await test("when every bridge is dead the error names the cause", async () => {
  mockFetch(() => ({ status: 502, body: "" }));
  const { readFeed } = await freshRss();
  try {
    await readFeed("https://example.com/dead.xml");
    throw new Error("expected a rejection");
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    ok(/cors\.dev|allorigins|rss2json/.test(message), `error names a bridge: ${message}`);
    ok(/502/.test(message), `error carries the status: ${message}`);
  }
});

await test("a real but empty feed is a success, not a reason to fail over", async () => {
  const empty = `<?xml version="1.0"?><rss version="2.0"><channel><title>Empty</title></channel></rss>`;
  const calls = mockFetch(() => ({ body: empty }));
  const { readFeed } = await freshRss();
  const items = await readFeed("https://example.com/empty.xml");
  eq(items, [], "no items");
  eq(calls.length, 1, "did not fail over");
});

console.log("Parsing");

await test("RDF feeds still parse after the transport rewrite", async () => {
  const RDF = `<?xml version="1.0"?>
  <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns="http://purl.org/rss/1.0/">
    <item><title>DW story</title><link>https://dw.com/a</link>
      <description>Summary here.</description></item>
  </rdf:RDF>`;
  mockFetch(() => ({ body: RDF }));
  const { readFeed } = await freshRss();
  const items = await readFeed("https://example.com/rdf.xml");
  eq(items.length, 1, "one item");
  eq(items[0].title, "DW story", "title");
});

/* -------------------------------------------------------------------------- */

// Leave timers behind by design in a couple of cases; exit explicitly.
console.log("");
if (failures.length) {
  console.error(`${failures.length} failed:\n${failures.map((line) => `  - ${line}`).join("\n")}`);
  process.exit(1);
}
console.log(`All ${passed} bridge checks passed.`);
process.exit(0);
