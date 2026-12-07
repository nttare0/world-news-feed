/**
 * Live news sources.
 *
 * Everything here is a real, public, key-less HTTP API. Each provider is
 * isolated so one outage never takes down the page, and every result is
 * normalised into the same `Article` shape:
 *
 *   { id, title, url, source, domain, section, publishedAt, image, summary,
 *     author, kind, points?, comments?, country?, language? }
 *
 * Sources used (all listed on github.com/public-apis/public-apis):
 *  - The Guardian open content (via rss2json)      -> world, politics, business...
 *  - GDELT DOC 2.0 API                              -> live global wire
 *  - Spaceflight News API v4                        -> space + science
 *  - Hacker News (Algolia)                          -> technology discussion
 *  - open.er-api.com                                -> reference exchange rates
 */

import { articleIdFromUrl, domainLabel, stripHtml, toTimestamp, truncate } from "./format.js";

/** @typedef {ReturnType<typeof normalise>} Article */

const CACHE_PREFIX = "ubuntu-news:v1:";
const DEFAULT_TTL = 5 * 60 * 1000;

/** @type {Map<string, { at: number, ttl: number, value: unknown }>} */
const memory = new Map();

/**
 * Fetch JSON with an abort timeout.
 * @param {string} url
 * @param {{ timeout?: number }} [options]
 */
export async function jsonFetch(url, { timeout = 12000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      mode: "cors",
      credentials: "omit",
    });
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
    const text = await response.text();
    try {
      return JSON.parse(text);
    } catch {
      throw new Error("Upstream returned a non-JSON payload");
    }
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Read-through cache with a sessionStorage mirror so a reload is instant.
 * @template T
 * @param {string} key
 * @param {number} ttl
 * @param {() => Promise<T>} loader
 * @returns {Promise<{ value: T, fetchedAt: number, stale: boolean }>}
 */
async function cached(key, ttl, loader) {
  const now = Date.now();
  const hit = memory.get(key);
  if (hit && now - hit.at < hit.ttl) {
    return { value: /** @type {T} */ (hit.value), fetchedAt: hit.at, stale: false };
  }

  const storageKey = CACHE_PREFIX + key;
  try {
    const raw = sessionStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (now - parsed.at < ttl) {
        memory.set(key, { at: parsed.at, ttl, value: parsed.value });
        return { value: /** @type {T} */ (parsed.value), fetchedAt: parsed.at, stale: false };
      }
    }
  } catch {
    /* storage can be unavailable in private mode — not fatal */
  }

  const value = await loader();
  memory.set(key, { at: now, ttl, value });
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({ at: now, value }));
  } catch {
    /* quota or disabled storage — ignore */
  }
  return { value, fetchedAt: now, stale: false };
}

/**
 * @param {Partial<Article> & { title: string, url: string }} input
 */
function normalise(input) {
  const url = input.url;
  return {
    id: articleIdFromUrl(url),
    title: stripHtml(input.title),
    url,
    source: input.source ?? "Unknown",
    domain: input.domain ?? safeHost(url),
    section: input.section ?? "world",
    publishedAt: toTimestamp(input.publishedAt ?? Date.now()),
    image: input.image || "",
    summary: truncate(stripHtml(input.summary ?? ""), 320),
    author: input.author ?? "",
    kind: input.kind ?? "wire",
    points: input.points ?? 0,
    comments: input.comments ?? 0,
    country: input.country ?? "",
    language: input.language ?? "English",
    external: input.kind !== "guardian",
  };
}

/** @param {string} url */
function safeHost(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/* -------------------------------------------------------------------------- */
/* The Guardian                                                               */
/* -------------------------------------------------------------------------- */

const GUARDIAN_FEEDS = {
  world: "world",
  politics: "politics",
  business: "business",
  technology: "technology",
  science: "science",
  sport: "sport",
  culture: "culture",
  environment: "environment",
};

/**
 * Guardian thumbnails arrive at 140px wide; widen them for editorial use.
 * @param {string} url
 */
function guardianImage(url = "") {
  if (!url) return "";
  return url.replace(/width=\d+/, "width=1200").replace(/([?&])s=[^&]+/, "$1s=0");
}

/**
 * The Guardian's open RSS is served with CORS headers through rss2json,
 * a free public JSON proxy for feeds.
 * @param {keyof GUARDIAN_FEEDS} section
 */
export async function fetchGuardian(section = "world") {
  const feed = GUARDIAN_FEEDS[section] ?? "world";
  const feedUrl = `https://www.theguardian.com/${feed}/rss`;
  const url = `https://api.rss2json.com/v1/api.json?count=20&rss_url=${encodeURIComponent(feedUrl)}`;

  const { value, fetchedAt } = await cached(`guardian:${section}`, DEFAULT_TTL, async () => {
    const payload = await jsonFetch(url);
    if (payload?.status !== "ok" || !Array.isArray(payload.items)) {
      throw new Error(payload?.message ?? "Guardian feed unavailable");
    }
    /** @type {Article[]} */
    const items = payload.items.map(
      (
        /** @type {{ title: string, link: string, description?: string, content?: string, pubDate?: string, author?: string, thumbnail?: string, enclosure?: { link?: string } }} */
        item,
      ) =>
        normalise({
          title: item.title,
          url: item.link,
          source: "The Guardian",
          domain: "theguardian.com",
          section,
          publishedAt: item.pubDate,
          image: guardianImage(item.thumbnail || item.enclosure?.link || ""),
          summary: item.description || item.content || "",
          author: item.author?.replace(/^theguardian\.com$/i, "") ?? "",
          kind: "guardian",
        }),
    );
    return items.filter((/** @type {Article} */ article) => article.title && article.url);
  });

  return { articles: value, fetchedAt };
}

/* -------------------------------------------------------------------------- */
/* GDELT DOC 2.0 — live global wire                                           */
/* -------------------------------------------------------------------------- */

/**
 * @param {{ query?: string, section?: string, limit?: number, timespan?: string }} [options]
 */
export async function fetchGdelt({ query = "", section = "world", limit = 24, timespan = "1d" } = {}) {
  const terms = query
    ? `${query}`
    : "sourcelang:english (breaking OR announces OR summit OR crisis OR election OR agreement)";
  const params = new URLSearchParams({
    query: `${terms} sourcelang:english`.replace(/sourcelang:english.*sourcelang:english/, "sourcelang:english"),
    mode: "artlist",
    format: "json",
    maxrecords: String(limit),
    timespan,
    sort: query ? "hybridrel" : "datedesc",
  });

  const { value, fetchedAt } = await cached(`gdelt:${section}:${query}:${limit}`, 3 * 60 * 1000, async () => {
    const payload = await jsonFetch(`https://api.gdeltproject.org/api/v2/doc/doc?${params}`);
    if (!Array.isArray(payload?.articles)) {
      throw new Error("GDELT did not return articles");
    }
    return payload.articles
      .map(
        (
          /** @type {{ url: string, title: string, seendate: string, socialimage?: string, domain?: string, sourcecountry?: string, language?: string }} */
          item,
        ) =>
          normalise({
            title: item.title,
            url: item.url,
            source: domainLabel(item.domain ?? ""),
            domain: item.domain ?? "",
            section,
            publishedAt: parseGdeltDate(item.seendate),
            image: item.socialimage ?? "",
            summary: "",
            kind: "wire",
            country: item.sourcecountry ?? "",
            language: item.language ?? "English",
          }),
      )
      .filter((/** @type {Article} */ article) => article.title && article.url)
      .sort((/** @type {Article} */ a, /** @type {Article} */ b) => b.publishedAt - a.publishedAt);
  });

  return { articles: value, fetchedAt };
}

/** GDELT timestamps look like `20261207T124500Z`. */
function parseGdeltDate(value = "") {
  const match = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/.exec(value);
  if (!match) return Date.now();
  const [, year, month, day, hour, minute, second] = match;
  return Date.UTC(+year, +month - 1, +day, +hour, +minute, +second);
}

/* -------------------------------------------------------------------------- */
/* Spaceflight News API                                                       */
/* -------------------------------------------------------------------------- */

export async function fetchSpaceNews(limit = 9) {
  const { value, fetchedAt } = await cached(`space:${limit}`, 10 * 60 * 1000, async () => {
    const payload = await jsonFetch(
      `https://api.spaceflightnewsapi.net/v4/articles/?limit=${limit}&ordering=-published_at`,
    );
    if (!Array.isArray(payload?.results)) throw new Error("Spaceflight News unavailable");
    return payload.results.map(
      (
        /** @type {{ id: number, title: string, url: string, image_url?: string, news_site?: string, summary?: string, published_at?: string, authors?: { name: string }[] }} */
        item,
      ) =>
        normalise({
          title: item.title,
          url: item.url,
          source: item.news_site ?? "Spaceflight News",
          section: "science",
          publishedAt: item.published_at,
          image: item.image_url ?? "",
          summary: item.summary ?? "",
          author: item.authors?.[0]?.name ?? "",
          kind: "space",
        }),
    );
  });

  return { articles: value, fetchedAt };
}

/* -------------------------------------------------------------------------- */
/* Hacker News (Algolia)                                                      */
/* -------------------------------------------------------------------------- */

export async function fetchHackerNews(limit = 8) {
  const { value, fetchedAt } = await cached(`hn:${limit}`, 5 * 60 * 1000, async () => {
    const payload = await jsonFetch(
      `https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=${limit}`,
    );
    if (!Array.isArray(payload?.hits)) throw new Error("Hacker News unavailable");
    return payload.hits.map(
      (
        /** @type {{ objectID: string, title?: string, url?: string, points?: number, num_comments?: number, created_at?: string, author?: string }} */
        item,
      ) =>
        normalise({
          title: item.title ?? "Untitled discussion",
          url: item.url || `https://news.ycombinator.com/item?id=${item.objectID}`,
          source: "Hacker News",
          domain: item.url ? safeHost(item.url) : "news.ycombinator.com",
          section: "technology",
          publishedAt: item.created_at,
          summary: "",
          author: item.author ?? "",
          kind: "hn",
          points: item.points ?? 0,
          comments: item.num_comments ?? 0,
        }),
    );
  });

  return { articles: value, fetchedAt };
}

/* -------------------------------------------------------------------------- */
/* Reference exchange rates                                                   */
/* -------------------------------------------------------------------------- */

const MARKET_SYMBOLS = ["EUR", "GBP", "JPY", "CNY", "KES", "RWF", "ZAR", "INR"];

export async function fetchMarkets() {
  const { value, fetchedAt } = await cached("markets", 30 * 60 * 1000, async () => {
    const payload = await jsonFetch("https://open.er-api.com/v6/latest/USD");
    if (payload?.result !== "success" || !payload.rates) throw new Error("Rates unavailable");
    return {
      updatedAt: toTimestamp(payload.time_last_update_unix * 1000),
      rates: MARKET_SYMBOLS.filter((code) => payload.rates[code]).map((code) => ({
        code,
        rate: Number(payload.rates[code]),
      })),
    };
  });

  return { ...value, fetchedAt };
}

/* -------------------------------------------------------------------------- */
/* Aggregated home feed                                                       */
/* -------------------------------------------------------------------------- */

/**
 * The homepage is composed of independent modules. `Promise.allSettled` means
 * a single slow or broken source renders an inline notice instead of an empty
 * page.
 */
export async function fetchHomeFeed() {
  const [world, gdelt, space, hackerNews, markets, politics, business, technology] =
    await Promise.allSettled([
      fetchGuardian("world"),
      fetchGdelt({ limit: 30 }),
      fetchSpaceNews(9),
      fetchHackerNews(8),
      fetchMarkets(),
      fetchGuardian("politics"),
      fetchGuardian("business"),
      fetchGuardian("technology"),
    ]);

  return {
    world: settled(world),
    wire: settled(gdelt),
    space: settled(space),
    hackerNews: settled(hackerNews),
    markets: settled(markets),
    politics: settled(politics),
    business: settled(business),
    technology: settled(technology),
    fetchedAt: Date.now(),
  };
}

/**
 * @template T
 * @param {PromiseSettledResult<{ articles: T[], fetchedAt: number }>} result
 */
function settled(result) {
  if (result.status === "fulfilled") return { ...result.value, error: "" };
  return {
    articles: /** @type {T[]} */ ([]),
    fetchedAt: 0,
    error: result.reason instanceof Error ? result.reason.message : "Feed unavailable",
  };
}

/**
 * Live search across the global wire + Hacker News.
 * @param {string} query
 */
export async function searchNews(query) {
  const trimmed = query.trim();
  if (!trimmed) return { articles: [], errors: [] };

  const results = await Promise.allSettled([
    fetchGdelt({ query: `"${trimmed}"`, limit: 40, timespan: "1w", section: "search" }).then(
      ({ articles }) => ({
        articles: articles.filter(
          (article) => /[a-z]/i.test(article.title) && !/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/.test(article.title),
        ),
      }),
    ),
    fetchHackerNews(10).then(({ articles }) => ({
      articles: articles.filter((article) =>
        `${article.title} ${article.domain}`.toLowerCase().includes(trimmed.toLowerCase()),
      ),
    })),
  ]);

  /** @type {Article[]} */
  const articles = [];
  const errors = [];
  for (const result of results) {
    if (result.status === "fulfilled") {
      articles.push(...result.value.articles);
    } else {
      errors.push(result.reason instanceof Error ? result.reason.message : "Source failed");
    }
  }

  const seen = new Set();
  return {
    articles: articles
      .filter((article) => {
        const key = article.title.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .sort((a, b) => b.publishedAt - a.publishedAt),
    errors,
  };
}

export { GUARDIAN_FEEDS };
