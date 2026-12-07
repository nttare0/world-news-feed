/**
 * Publisher RSS/Atom, fetched as XML and parsed in the browser.
 *
 * Browser pages cannot read most publisher feeds directly: the feeds are
 * same-origin-less XML with no CORS headers. Two bridges are used, in order:
 *
 *   1. `proxy.cors.dev` — a key-less CORS proxy that returns the feed *verbatim*
 *      (every item, every `media:` image, the full description) and allows
 *      roughly 600 requests/minute per client.
 *   2. `api.rss2json.com` — the older JSON bridge. Kept as a fallback, but its
 *      free tier only hands back 10 items and throttles to 120 requests/minute
 *      per IP. Loading eight feeds at once on a section page routinely tripped
 *      that limit, which is what produced the "no stories" pages.
 *
 * Parsing is done with `DOMParser` against the real XML, so namespaced nodes
 * (`media:content`, `content:encoded`, `dc:date`) are read as published instead
 * of being flattened away by a JSON bridge.
 */

/** @typedef {{ title: string, link: string, published: string, summary: string, image: string, categories: string[], author: string }} FeedItem */

const PROXY = "https://proxy.cors.dev/";
const BRIDGE = "https://api.rss2json.com/v1/api.json";

/* -------------------------------------------------------------------------- */
/* Transport                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * The same feed is often requested by two mounted components at once (one page
 * and its ticker). Sharing the in-flight promise halves the proxy calls and
 * stops a burst of duplicates on first paint.
 * @type {Map<string, Promise<FeedItem[]>>}
 */
const pending = new Map();

const MAX_IN_FLIGHT = 4;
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

/**
 * GET with a timeout, honouring `Retry-After` once on a 429.
 * @param {string} url
 * @param {{ timeout?: number, accept?: string }} [options]
 */
async function get(url, { timeout = 14000, accept = "text/xml, application/xml;q=0.9, */*;q=0.8" } = {}) {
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
        const wait = Math.min(4000, Number(response.headers.get("Retry-After") ?? 1) * 1000 || 1200);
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
 * Parse RSS 2.0 or Atom into plain items. Returns an empty list (never throws)
 * when the payload is not a feed, so a bad upstream becomes "no items here"
 * rather than a broken page.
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
 * Fetch one publisher feed and return its items.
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
  let proxyError = null;

  await acquire();
  try {
    const xml = await get(`${PROXY}${url}`);
    const items = parseFeed(xml);
    if (items.length) return items;
    if (/<rss|<feed|<rdf:RDF/i.test(xml)) return []; // real but empty feed
    proxyError = new Error("Bridge returned no feed");
  } catch (error) {
    proxyError = error;
  } finally {
    release();
  }

  // Fallback: the JSON bridge. Ten items is enough to keep a desk populated.
  try {
    const raw = await get(`${BRIDGE}?count=20&rss_url=${encodeURIComponent(url)}`, {
      accept: "application/json",
    });
    const payload = JSON.parse(raw);
    if (payload?.status !== "ok" || !Array.isArray(payload.items)) {
      throw new Error(payload?.message ?? "Feed unavailable");
    }
    return payload.items
      .map((/** @type {any} */ item) => ({
        title: String(item.title ?? ""),
        link: String(item.link ?? ""),
        published: String(item.pubDate ?? ""),
        summary: String(item.description ?? item.content ?? ""),
        image: String(item.thumbnail || item.enclosure?.thumbnail || item.enclosure?.link || ""),
        categories: Array.isArray(item.categories) ? item.categories : [],
        author: String(item.author ?? ""),
      }))
      .filter((item) => item.title && item.link);
  } catch (error) {
    throw new Error(
      proxyError instanceof Error && proxyError.message
        ? proxyError.message
        : error instanceof Error
          ? error.message
          : "Feed unavailable",
    );
  }
}
