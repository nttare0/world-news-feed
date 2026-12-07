/**
 * Publisher RSS/Atom, fetched as XML and parsed in the browser.
 *
 * Browser pages cannot read most publisher feeds directly: the feeds are
 * same-origin-less XML with no CORS headers. So every feed goes through a
 * bridge, and there are three of them:
 *
 *   1. `proxy.cors.dev`    — returns the feed verbatim, ~600 req/min per IP.
 *   2. `api.allorigins.win` — returns the feed verbatim, no key, and is a
 *                            genuinely different operator and network path.
 *   3. `api.rss2json.com`  — JSON bridge, free tier only 10 items at 120
 *                            req/min. Last resort.
 *
 * Three changes make this reliable, and all three came out of a section page
 * that rendered nothing while the front page rendered fine:
 *
 *   **Hedging.** Waiting for one bridge to time out before trying the next
 *   meant a dead bridge cost a full timeout on *every* feed. A second bridge is
 *   now started after 2.5 s in parallel with the first, and the first good
 *   answer wins. A slow bridge costs 2.5 s instead of 14 s.
 *
 *   **Health.** A bridge that fails twice is skipped for a minute, so one dead
 *   operator does not slow down every request on the site until it recovers.
 *
 *   **Honest failure.** `loadFeed` reports *which* bridges failed and why, so a
 *   section can say "the bridge is down" rather than "there is no news".
 *
 * Parsing is done with `DOMParser` against the real XML, so namespaced nodes
 * (`media:content`, `content:encoded`, `dc:date`) are read as published instead
 * of being flattened away by a JSON bridge.
 */

/** @typedef {{ title: string, link: string, published: string, summary: string, image: string, categories: string[], author: string }} FeedItem */
/** @typedef {{ id: string, build: (url: string) => string, kind: "raw" | "json" }} Bridge */

/** @type {Bridge[]} */
export const BRIDGES = [
  {
    id: "cors.dev",
    kind: "raw",
    build: (url) => `https://proxy.cors.dev/${url}`,
  },
  {
    id: "allorigins",
    kind: "raw",
    build: (url) => `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
  },
  {
    id: "rss2json",
    kind: "json",
    build: (url) =>
      `https://api.rss2json.com/v1/api.json?count=20&rss_url=${encodeURIComponent(url)}`,
  },
];

/** How long one bridge attempt may take before it is abandoned. */
const ATTEMPT_TIMEOUT = 9000;
/** How long a bridge may stay silent before a second one is started alongside. */
const HEDGE_AFTER = 2500;
/** Consecutive failures before a bridge is benched, and for how long. */
const FAIL_THRESHOLD = 2;
const BENCH_MS = 60_000;

const MAX_IN_FLIGHT = 6;
let inFlight = 0;
/** @type {Array<() => void>} */
const waiting = [];

async function acquire() {
  if (inFlight < MAX_IN_FLIGHT) {
    inFlight += 1;
    return;
  }
  await new Promise((resolve) => waiting.push(/** @type {any} */ (resolve)));
  inFlight += 1;
}

function release() {
  inFlight = Math.max(0, inFlight - 1);
  const next = waiting.shift();
  if (next) next();
}

/* -------------------------------------------------------------------------- */
/* Bridge health                                                              */
/* -------------------------------------------------------------------------- */

/** @type {Map<string, { fails: number, benchUntil: number, ok: number, bad: number }>} */
const health = new Map();

/** @param {string} id */
function record(id) {
  if (!health.has(id)) health.set(id, { fails: 0, benchUntil: 0, ok: 0, bad: 0 });
  return /** @type {{ fails: number, benchUntil: number, ok: number, bad: number }} */ (
    health.get(id)
  );
}

/** @param {string} id */
function succeeded(id) {
  const entry = record(id);
  entry.fails = 0;
  entry.ok += 1;
  entry.benchUntil = 0;
}

/** @param {string} id */
function failed(id) {
  const entry = record(id);
  entry.fails += 1;
  entry.bad += 1;
  if (entry.fails >= FAIL_THRESHOLD) entry.benchUntil = Date.now() + BENCH_MS;
}

/** @param {string} id */
function benched(id) {
  const entry = health.get(id);
  return Boolean(entry && entry.benchUntil > Date.now());
}

/** Snapshot of bridge state, for the diagnostics panel. */
export function bridgeHealth() {
  return BRIDGES.map((bridge) => {
    const entry = health.get(bridge.id);
    return {
      id: bridge.id,
      ok: entry?.ok ?? 0,
      bad: entry?.bad ?? 0,
      benched: benched(bridge.id),
    };
  });
}

/* -------------------------------------------------------------------------- */
/* Transport                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * The same feed is often requested by two mounted components at once (one page
 * and its ticker). Sharing the in-flight promise halves the bridge calls and
 * stops a burst of duplicates on first paint.
 * @type {Map<string, Promise<FeedItem[]>>}
 */
const pending = new Map();

/**
 * GET with a timeout, honouring `Retry-After` once on a 429.
 * @param {string} url
 * @param {{ timeout?: number, accept?: string }} [options]
 */
async function get(url, { timeout = ATTEMPT_TIMEOUT, accept = "text/xml, application/xml;q=0.9, */*;q=0.8" } = {}) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: accept },
        mode: "cors",
        credentials: "omit",
      });
      if (response.status === 429 && attempt === 0) {
        const wait = Math.min(3000, Number(response.headers.get("Retry-After") ?? 1) * 1000 || 1200);
        clearTimeout(timer);
        await delay(wait);
        continue;
      }
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      return await response.text();
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error("Feed is rate limited");
}

/** @param {number} ms */
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/* -------------------------------------------------------------------------- */
/* XML → items                                                                */
/* -------------------------------------------------------------------------- */

/**
 * @param {Element} node
 * @param {string} name
 */
function text(node, name) {
  const found = node.getElementsByTagName(name)[0];
  return found?.textContent?.trim() ?? "";
}

/**
 * Read every `media:content` / `media:thumbnail` and pick a large enough one.
 * Feeds usually ship several sizes (140px → 1200px); the smallest is useless on
 * a card, so the widest is chosen.
 * @param {Element} node
 */
function mediaImage(node) {
  /** @type {string[]} */
  const candidates = [];
  for (const tag of ["media:content", "media:thumbnail"]) {
    for (const el of Array.from(node.getElementsByTagName(tag))) {
      const url = el.getAttribute("url") ?? "";
      if (!url || !/^https?:\/\//i.test(url)) continue;
      const kind = (el.getAttribute("type") ?? el.getAttribute("medium") ?? "").toLowerCase();
      if (kind && !/image/.test(kind) && tag === "media:content") continue;
      candidates.push(url);
    }
  }
  if (!candidates.length) return "";
  return candidates.reduce((best, url) => (imageWidth(url) > imageWidth(best) ? url : best), candidates[0]);
}

/**
 * Two of the biggest image CDNs publish the width in the path, so the largest
 * ready-made size can be chosen without ever rewriting a signed URL.
 * @param {string} url
 */
function imageWidth(url) {
  // The delivered size is usually spelled out in the query string.
  const query = /[?&]width=(\d+)/.exec(url);
  if (query) return Number(query[1]);
  const guim = /\/(\d+)_(\d+)_(\d+)_(\d+)\/master\//.exec(url);
  if (guim) return Number(guim[3]);
  const bbc = /\/ace\/(?:standard|cpsprodpb)\/(\d+)\//.exec(url);
  if (bbc) return Number(bbc[1]);
  const france = /\/w:(\d+)\//.exec(url);
  if (france) return Number(france[1]);
  return 0;
}

/**
 * Some feeds publish the picture only as an `<img>` inside the summary HTML.
 * Feeds in the wild also emit `src="undefined"` placeholders, so anything that
 * is not an absolute http(s) URL is discarded.
 * @param {string} html
 */
function imageFromHtml(html = "") {
  for (const match of String(html).matchAll(/<img[^>]+src=["']([^"']+)["']/gi)) {
    const url = match[1];
    if (/^https?:\/\//i.test(url) && !/rss-pixel|tracking/i.test(url)) return url;
  }
  return "";
}

/**
 * @param {Element} node
 */
function enclosureImage(node) {
  for (const el of Array.from(node.getElementsByTagName("enclosure"))) {
    const url = el.getAttribute("url") ?? "";
    const type = el.getAttribute("type") ?? "";
    if (url && (/image/i.test(type) || /\.(jpe?g|png|webp|gif|avif)(\?|$)/i.test(url))) return url;
  }
  return "";
}

/**
 * @param {Element} node
 * @returns {FeedItem}
 */
function readItem(node) {
  // Atom entries put the URL in an attribute rather than a text node.
  const atomLink = Array.from(node.getElementsByTagName("link")).find(
    (el) => (el.getAttribute("rel") ?? "alternate") === "alternate" && el.getAttribute("href"),
  );
  const guid = text(node, "guid") || text(node, "id");
  const link =
    text(node, "link") ||
    atomLink?.getAttribute("href") ||
    // Some feeds publish an opaque guid; only accept it when it is a URL.
    (/^https?:\/\//.test(guid) ? guid : "");

  const summary =
    text(node, "description") ||
    text(node, "summary") ||
    text(node, "content:encoded") ||
    text(node, "content");

  const published =
    text(node, "pubDate") || text(node, "dc:date") || text(node, "published") || text(node, "updated");

  const categories = Array.from(node.getElementsByTagName("category"))
    .map((el) => el.textContent?.trim() ?? "")
    .filter(Boolean);

  const image =
    mediaImage(node) ||
    enclosureImage(node) ||
    imageFromHtml(text(node, "content:encoded")) ||
    imageFromHtml(summary);

  return {
    title: text(node, "title"),
    link,
    published,
    summary,
    image,
    categories,
    author: text(node, "dc:creator") || text(node, "author"),
  };
}

/**
 * Parse RSS 2.0, Atom or RDF into plain items. Returns an empty list (never
 * throws) when the payload is not a feed, so a bad upstream becomes "no items
 * here" rather than a broken page.
 * `Parser` defaults to the browser's `DOMParser`; the test suite injects a
 * minimal stand-in so the same code path runs under Node.
 * @param {string} xml
 * @param {typeof DOMParser} [Parser]
 * @returns {FeedItem[]}
 */
export function parseFeed(xml, Parser = globalThis.DOMParser) {
  if (typeof Parser !== "function" || !xml) return [];
  const doc = new Parser().parseFromString(xml, "text/xml");
  if (doc.getElementsByTagName("parsererror").length) return [];

  const rssItems = Array.from(doc.getElementsByTagName("item"));
  if (rssItems.length) return rssItems.map(readItem).filter((item) => item.title && item.link);

  const entries = Array.from(doc.getElementsByTagName("entry"));
  if (entries.length) return entries.map(readItem).filter((item) => item.title && item.link);

  return [];
}

/* -------------------------------------------------------------------------- */
/* Fetch                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * Try one bridge. Resolves to items, or rejects with a reason.
 * @param {Bridge} bridge
 * @param {string} url
 */
async function viaBridge(bridge, url) {
  const encode = bridge.kind === "json";
  const raw = await get(bridge.build(url), {
    accept: encode ? "application/json" : "text/xml, application/xml;q=0.9, */*;q=0.8",
  });

  if (encode) {
    const payload = JSON.parse(raw);
    if (payload?.status !== "ok" || !Array.isArray(payload.items)) {
      throw new Error(payload?.message ?? "Bridge returned no items");
    }
    return payload.items
      .map((item) => ({
        title: String(item.title ?? ""),
        link: String(item.link ?? ""),
        published: String(item.pubDate ?? ""),
        summary: String(item.description ?? item.content ?? ""),
        image: String(item.thumbnail || item.enclosure?.thumbnail || item.enclosure?.link || ""),
        categories: Array.isArray(item.categories) ? item.categories : [],
        author: String(item.author ?? ""),
      }))
      .filter((item) => item.title && item.link);
  }

  const items = parseFeed(raw);
  // A real but empty feed is a success, not a failure: do not fail over.
  if (items.length) return items;
  if (/<rss|<feed|<rdf:RDF/i.test(raw)) return [];
  throw new Error("Bridge returned no feed");
}

/**
 * Fetch one publisher feed, hedging across bridges.
 *
 * Bridges are tried in order, but a second one is started after `HEDGE_AFTER`
 * without waiting for the first to fail. The first usable answer wins and the
 * rest are abandoned, so the reader waits for the fastest bridge rather than
 * the slowest one.
 *
 * @param {string} url
 * @returns {Promise<FeedItem[]>}
 */
export function readFeed(url) {
  const running = pending.get(url);
  if (running) return running;
  const request = loadFeed(url).finally(() => pending.delete(url));
  pending.set(url, request);
  return request;
}

/**
 * @param {string} url
 * @returns {Promise<FeedItem[]>}
 */
async function loadFeed(url) {
  const fresh = BRIDGES.filter((bridge) => !benched(bridge.id));
  const stale = BRIDGES.filter((bridge) => benched(bridge.id));
  const order = [...fresh, ...stale];

  /** @type {string[]} */
  const errors = [];

  return new Promise((resolve, reject) => {
    let next = 0;
    let live = 0;
    let done = false;
    /** @type {any} */
    let hedgeTimer = null;
    /** @type {any} */
    let deadline = null;

    const stop = () => {
      done = true;
      clearTimeout(hedgeTimer);
      clearTimeout(deadline);
    };

    /** @param {FeedItem[]} items */
    const win = (items) => {
      if (done) return;
      stop();
      resolve(items);
    };

    const lose = () => {
      if (done) return;
      stop();
      // Prefer a bridge-specific reason over a generic one.
      reject(new Error(errors[0] ?? "Feed unavailable"));
    };

    const launch = () => {
      if (done) return;
      const bridge = order[next];
      next += 1;

      if (!bridge) {
        // Nothing left to start; give the live attempts their chance to land.
        if (live === 0) lose();
        return;
      }

      live += 1;
      acquire()
        .then(() => viaBridge(bridge, url))
        .then((items) => {
          succeeded(bridge.id);
          win(items);
        })
        .catch((error) => {
          failed(bridge.id);
          errors.push(`${bridge.id}: ${error instanceof Error ? error.message : String(error)}`);
        })
        .finally(() => {
          release();
          live -= 1;
          // Either start the next bridge now, or give up if none is left.
          if (!done) launch();
        });

      // Hedge: if this bridge is still silent, start a second one alongside it.
      clearTimeout(hedgeTimer);
      hedgeTimer = setTimeout(launch, HEDGE_AFTER);
    };

    // Hard ceiling: never leave a caller waiting on a wedged bridge.
    deadline = setTimeout(lose, ATTEMPT_TIMEOUT + HEDGE_AFTER * 2);

    launch();
  });
}
