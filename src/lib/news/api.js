/**
 * Live news, video and reference data.
 *
 * Every endpoint here is a free, key-less, public API or a public RSS feed.
 * Publisher feeds are read as XML through one CORS bridge (see news/rss.js).
 * Each provider is isolated so one outage never blanks a page, and every
 * section is built from *several* desks so a single dead feed is invisible.
 *
 * Headlines  — BBC, Guardian, NPR, Al Jazeera, DW, France 24, ESPN (RSS)
 * Search     — GDELT DOC 2.0 (best effort: it is rate limited and only used as
 *              a supplement, never as a section's only source)
 * Technology — Hacker News (Algolia), DEV.to
 * Science    — Spaceflight News
 * Video      — NASA Images & Video, Wikimedia Commons
 * Reference  — open.er-api.com exchange rates
 */

import { domainLabel, toTimestamp, truncate } from "./format.js";
import { normalise, safeHost, upgradeImage, usableUrl } from "./core.js";
import { readFeed } from "./rss.js";

export { isUsableImage } from "./core.js";

const CACHE_PREFIX = "ubuntu-news:v2:";
const DEFAULT_TTL = 5 * 60 * 1000;

/** @type {Map<string, { at: number, ttl: number, value: unknown }>} */
const memory = new Map();

/* -------------------------------------------------------------------------- */
/* Transport                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * Fetch JSON with an abort timeout, honouring one `Retry-After` on a 429.
 * @param {string} url
 * @param {{ timeout?: number }} [options]
 */
export async function jsonFetch(url, { timeout = 12000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    let response;
    try {
      response = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: "application/json" },
        mode: "cors",
        credentials: "omit",
      });
    } catch (error) {
      // `fetch` rejects for two very different reasons and they used to look
      // identical in the UI. An abort is a timeout; anything else is the
      // request never completing (no network, DNS, CORS, or a blocker).
      if (controller.signal.aborted) throw new Error("Request timed out");
      throw new Error(
        typeof navigator !== "undefined" && navigator.onLine === false
          ? "You are offline"
          : "Request did not complete — network, CORS or a blocker",
      );
    }
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`.trim());
    }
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

  try {
    const value = await loader();
    memory.set(key, { at: now, ttl, value });
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({ at: now, value }));
    } catch {
      /* quota or disabled storage — ignore */
    }
    return { value, fetchedAt: now, stale: false };
  } catch (error) {
    // A failed refresh must never replace a copy that was already good: the
    // last successful payload keeps the desk readable instead of blank.
    const previous = memory.get(key);
    if (previous) return { value: /** @type {T} */ (previous.value), fetchedAt: previous.at, stale: true };
    throw error;
  }
}

/* -------------------------------------------------------------------------- */
/* Publisher feeds                                                           */
/* -------------------------------------------------------------------------- */

/**
 * @type {Record<string, { url: string, source: string, domain: string, section?: string }>}
 */
const FEEDS = {
  bbcWorld: { url: "https://feeds.bbci.co.uk/news/world/rss.xml", source: "BBC", domain: "bbc.co.uk" },
  bbcPolitics: { url: "https://feeds.bbci.co.uk/news/politics/rss.xml", source: "BBC", domain: "bbc.co.uk" },
  bbcBusiness: { url: "https://feeds.bbci.co.uk/news/business/rss.xml", source: "BBC", domain: "bbc.co.uk" },
  bbcTech: { url: "https://feeds.bbci.co.uk/news/technology/rss.xml", source: "BBC", domain: "bbc.co.uk" },
  bbcScience: { url: "https://feeds.bbci.co.uk/news/science_and_environment/rss.xml", source: "BBC", domain: "bbc.co.uk" },
  bbcSport: { url: "https://feeds.bbci.co.uk/sport/rss.xml", source: "BBC", domain: "bbc.co.uk" },
  bbcCulture: { url: "https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml", source: "BBC", domain: "bbc.co.uk" },

  guardianWorld: { url: "https://www.theguardian.com/world/rss", source: "Guardian", domain: "theguardian.com" },
  guardianPolitics: { url: "https://www.theguardian.com/politics/rss", source: "Guardian", domain: "theguardian.com" },
  guardianBusiness: { url: "https://www.theguardian.com/business/rss", source: "Guardian", domain: "theguardian.com" },
  guardianTech: { url: "https://www.theguardian.com/technology/rss", source: "Guardian", domain: "theguardian.com" },
  guardianScience: { url: "https://www.theguardian.com/science/rss", source: "Guardian", domain: "theguardian.com" },
  guardianSport: { url: "https://www.theguardian.com/sport/rss", source: "Guardian", domain: "theguardian.com" },
  guardianCulture: { url: "https://www.theguardian.com/culture/rss", source: "Guardian", domain: "theguardian.com" },
  guardianEnvironment: { url: "https://www.theguardian.com/environment/rss", source: "Guardian", domain: "theguardian.com" },

  nprNews: { url: "https://feeds.npr.org/1001/rss.xml", source: "NPR", domain: "npr.org" },
  nprPolitics: { url: "https://feeds.npr.org/1014/rss.xml", source: "NPR", domain: "npr.org" },
  nprBusiness: { url: "https://feeds.npr.org/1006/rss.xml", source: "NPR", domain: "npr.org" },
  nprTech: { url: "https://feeds.npr.org/1019/rss.xml", source: "NPR", domain: "npr.org" },
  nprScience: { url: "https://feeds.npr.org/1007/rss.xml", source: "NPR", domain: "npr.org" },
  nprCulture: { url: "https://feeds.npr.org/1008/rss.xml", source: "NPR", domain: "npr.org" },

  aljazeera: { url: "https://www.aljazeera.com/xml/rss/all.xml", source: "Al Jazeera", domain: "aljazeera.com" },
  dwWorld: { url: "https://rss.dw.com/rdf/rss-en-world", source: "DW", domain: "dw.com" },
  dwAll: { url: "https://rss.dw.com/rdf/rss-en-all", source: "DW", domain: "dw.com" },
  france24: { url: "https://www.france24.com/en/rss", source: "France 24", domain: "france24.com" },
  espn: { url: "https://www.espn.com/espn/rss/news", source: "ESPN", domain: "espn.com" },
};

/**
 * Read one publisher feed.
 * @param {keyof typeof FEEDS} key
 * @param {string} [section]
 */
export async function fetchRss(key, section = "world") {
  const feed = FEEDS[key];
  if (!feed) throw new Error(`Unknown feed: ${key}`);

  const { value, fetchedAt, stale } = await cached(`feed:${key}`, DEFAULT_TTL, async () =>
    (await readFeed(feed.url))
      .map((item) => {
        // Al Jazeera appends a tracking querystring to every link.
        const url = item.link.replace(/([?&])traffic_source=rss\b/, "$1").replace(/[?&]$/, "");
        return normalise({
          title: item.title,
          url,
          source: feed.source,
          domain: feed.domain,
          section,
          publishedAt: item.published,
          image: upgradeImage(usableUrl(item.image)),
          summary: item.summary,
          author: item.author.replace(/^theguardian\.com$/i, ""),
          kind: "press",
          tags: item.categories.filter(Boolean).slice(0, 4),
        });
      })
      .filter((article) => article.title && article.url),
  );

  return { articles: value, fetchedAt, stale };
}

/**
 * Section → the desks that fill it. Four publishers per desk, so any two can
 * be down (or slow) and the page still reads as a full page.
 * @type {Record<string, (keyof typeof FEEDS)[]>}
 */
const SECTION_FEEDS = {
  world: ["bbcWorld", "guardianWorld", "nprNews", "aljazeera", "dwWorld"],
  politics: ["bbcPolitics", "guardianPolitics", "nprPolitics", "aljazeera"],
  business: ["bbcBusiness", "guardianBusiness", "nprBusiness", "dwAll"],
  technology: ["bbcTech", "guardianTech", "nprTech", "aljazeera"],
  science: ["bbcScience", "guardianScience", "nprScience", "dwAll"],
  sport: ["bbcSport", "guardianSport", "espn"],
  culture: ["bbcCulture", "guardianCulture", "nprCulture", "france24"],
  environment: ["guardianEnvironment", "bbcScience", "nprScience", "dwAll"],
};

/* -------------------------------------------------------------------------- */
/* GDELT DOC 2.0 — best effort                                                */
/* -------------------------------------------------------------------------- */

/**
 * GDELT is strict and easily rate limited: OR groups must be parenthesised
 * without inner quotes, quoted phrases inside parens are rejected outright, and
 * bursts are answered with a 429. It is therefore a *supplement* — sections are
 * already full from RSS before this is asked for anything — and a failure here
 * degrades to nothing rather than to an error.
 *
 * @param {{ query?: string, section?: string, limit?: number, timespan?: string }} [options]
 */
export async function fetchGdelt({ query = "", section = "world", limit = 24, timespan = "1d" } = {}) {
  const terms = query ? gdeltQuery(query) : "election";
  if (!terms) return { articles: [], fetchedAt: Date.now(), stale: false };

  const params = new URLSearchParams({
    query: `${terms} sourcelang:english`,
    mode: "artlist",
    format: "json",
    maxrecords: String(limit),
    timespan,
    sort: query ? "hybridrel" : "datedesc",
  });

  try {
    const { value, fetchedAt } = await cached(`gdelt:${section}:${terms}:${limit}`, 10 * 60 * 1000, async () => {
      // A supplement deserves a supplement's budget: 6 s, not the 12 s a
      // section's own feeds get. GDELT throttles hard and its index can lag by
      // weeks, so it must never be the slowest thing on the page.
      const payload = await jsonFetch(`https://api.gdeltproject.org/api/v2/doc/doc?${params}`, {
        timeout: 6000,
      });
      if (!Array.isArray(payload?.articles)) throw new Error("News index did not return articles");
      return payload.articles
        .map((/** @type {any} */ item) =>
          normalise({
            title: item.title,
            url: item.url,
            source: domainLabel(item.domain ?? ""),
            domain: item.domain ?? "",
            section,
            publishedAt: parseGdeltDate(item.seendate),
            image: usableUrl(item.socialimage),
            summary: "",
            kind: "wire",
            country: item.sourcecountry ?? "",
            language: item.language ?? "English",
          }),
        )
        .filter((/** @type {any} */ article) => article.title && article.url)
        .sort((/** @type {any} */ a, /** @type {any} */ b) => b.publishedAt - a.publishedAt);
    });
    return { articles: value, fetchedAt, stale: false };
  } catch {
    // Rate limited or rejected: a supplement that is missing is not an error.
    return { articles: [], fetchedAt: Date.now(), stale: true };
  }
}

/**
 * Turn a human query into one GDELT accepts.
 *
 * A multi-word query is already an implicit AND in GDELT (and both words must
 * appear in the same article), so it needs no operators at all. A single word
 * is used bare — never quoted, because quoting inside parentheses is exactly
 * the syntax GDELT rejects.
 * @param {string} query
 */
export function gdeltQuery(query) {
  const words = query
    .replace(/["()]/g, " ")
    .split(/\s+/)
    .map((word) => word.replace(/[^\p{L}\p{N}'’.-]/gu, ""))
    .filter(
      (word) =>
        word.length > 1 &&
        !/^(and|or|not|the|a|an|of|in|on|at|to|for|from|by|with|as|is|are|was|were|be)$/i.test(word),
    )
    .slice(0, 6);
  return words.join(" ");
}

/** GDELT timestamps look like `20261207T124500Z`. */
function parseGdeltDate(value = "") {
  const match = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/.exec(value);
  if (!match) return Date.now();
  const [, year, month, day, hour, minute, second] = match;
  return Date.UTC(+year, +month - 1, +day, +hour, +minute, +second);
}

/* -------------------------------------------------------------------------- */
/* Spaceflight News                                                           */
/* -------------------------------------------------------------------------- */

export async function fetchSpaceNews(limit = 9) {
  const { value, fetchedAt } = await cached(`space:${limit}`, 10 * 60 * 1000, async () => {
    const payload = await jsonFetch(
      `https://api.spaceflightnewsapi.net/v4/articles/?limit=${limit}&ordering=-published_at`,
    );
    if (!Array.isArray(payload?.results)) throw new Error("Spaceflight feed unavailable");
    return payload.results.map((/** @type {any} */ item) =>
      normalise({
        title: item.title,
        url: item.url,
        source: item.news_site ?? "Spaceflight",
        section: "science",
        publishedAt: item.published_at,
        image: usableUrl(item.image_url),
        summary: item.summary ?? "",
        author: item.authors?.[0]?.name ?? "",
        kind: "space",
        tags: item.launches?.length ? ["launch"] : [],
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
    if (!Array.isArray(payload?.hits)) throw new Error("Discussion feed unavailable");
    return payload.hits.map((/** @type {any} */ item) =>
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
/* DEV.to — community technology writing (with cover images)                  */
/* -------------------------------------------------------------------------- */

export async function fetchDevTo(limit = 10) {
  const { value, fetchedAt } = await cached(`devto:${limit}`, 10 * 60 * 1000, async () => {
    const payload = await jsonFetch(`https://dev.to/api/articles?per_page=${limit}&top=2`);
    if (!Array.isArray(payload)) throw new Error("DEV feed unavailable");
    return payload.map((/** @type {any} */ item) =>
      normalise({
        title: item.title,
        url: item.url,
        source: "DEV Community",
        domain: "dev.to",
        section: "technology",
        publishedAt: item.published_at,
        image: usableUrl(item.cover_image || item.social_image),
        summary: item.description ?? "",
        author: item.user?.name ?? "",
        kind: "dev",
        tags: Array.isArray(item.tag_list) ? item.tag_list.slice(0, 4) : [],
        readingTime: item.reading_time_minutes ?? 0,
        comments: item.comments_count ?? 0,
      }),
    );
  });

  return { articles: value, fetchedAt };
}

/* -------------------------------------------------------------------------- */
/* Video: NASA media library + Wikimedia Commons                              */
/* -------------------------------------------------------------------------- */

/**
 * @typedef {object} VideoItem
 * @property {string} id
 * @property {string} title
 * @property {string} description
 * @property {string} thumb
 * @property {string} src
 * @property {string} page
 * @property {string} credit
 * @property {string} license
 * @property {number} publishedAt
 * @property {number} duration
 * @property {string} section
 * @property {string} provider
 */

/** NASA video search. Assets are direct MP4s served with CORS. */
async function fetchNasaVideos(query = "earth", limit = 6) {
  const payload = await jsonFetch(
    `https://images-api.nasa.gov/search?media_type=video&q=${encodeURIComponent(query)}&page_size=${limit}`,
  );
  const items = payload?.collection?.items ?? [];
  return items.map((/** @type {any} */ item) => {
    const data = item.data?.[0] ?? {};
    const thumbs = item.links ?? [];
    const large = thumbs.find((/** @type {any} */ l) => /~large\.jpg$/.test(l.href));
    const medium = thumbs.find((/** @type {any} */ l) => /~medium\.jpg$/.test(l.href));
    return {
      id: `nasa:${data.nasa_id}`,
      title: data.title ?? "NASA video",
      description: truncate(data.description ?? "", 220),
      thumb: large?.href || medium?.href || "",
      // The asset manifest is resolved lazily on the video page.
      src: "",
      manifest: item.href,
      page: `https://images.nasa.gov/details/${encodeURIComponent(data.nasa_id ?? "")}`,
      credit: data.secondary_creator || data.center || "NASA",
      license: "Public domain",
      publishedAt: toTimestamp(data.date_created),
      duration: 0,
      section: "science",
      provider: "NASA",
    };
  });
}

/** Wikimedia Commons video search. Returns direct WebM/Ogv files with posters. */
async function fetchCommonsVideos(query = "news", limit = 6) {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    origin: "*",
    generator: "search",
    gsrsearch: `filetype:video ${query}`,
    gsrnamespace: "6",
    gsrlimit: String(limit * 2),
    prop: "imageinfo",
    iiprop: "url|size|extmetadata",
    iiurlwidth: "1280",
    iiextmetadatafilter: "LicenseShortName|Artist",
  });
  const payload = await jsonFetch(`https://commons.wikimedia.org/w/api.php?${params}`, {
    timeout: 15000,
  });
  const pages = Object.values(payload?.query?.pages ?? {});
  return pages
    .map((/** @type {any} */ page) => {
      const info = page.imageinfo?.[0];
      if (!info) return null;
      return {
        id: `commons:${page.pageid}`,
        title: String(page.title).replace(/^File:/, "").replace(/\.(webm|ogv|mp4)$/i, ""),
        description: "",
        thumb: info.thumburl || "",
        src: info.url || "",
        page: info.descriptionurl || "",
        credit: String(info.extmetadata?.Artist?.value ?? "Wikimedia Commons").replace(/<[^>]+>/g, "").trim(),
        license: String(info.extmetadata?.LicenseShortName?.value ?? "CC").replace(/<[^>]+>/g, "").trim(),
        publishedAt: Date.now(),
        duration: Math.round(Number(info.duration ?? 0)),
        section: "world",
        provider: "Commons",
      };
    })
    .filter((/** @type {VideoItem | null} */ v) => Boolean(v?.src && v.thumb))
    .filter((/** @type {VideoItem} */ v) => v.duration > 8 && v.duration < 1800)
    .slice(0, limit);
}

/**
 * Resolve a NASA asset manifest into a playable MP4.
 * @param {string} manifest
 */
export async function resolveNasaVideo(manifest) {
  if (!manifest) return "";
  const assets = await jsonFetch(manifest);
  if (!Array.isArray(assets)) return "";
  const pick =
    assets.find((/** @type {string} */ a) => /~medium\.mp4$/.test(a)) ||
    assets.find((/** @type {string} */ a) => /~small\.mp4$/.test(a)) ||
    assets.find((/** @type {string} */ a) => /\.mp4$/.test(a)) ||
    "";
  return pick ? pick.replace(/^http:/, "https:") : "";
}

/** Combined video feed. */
export async function fetchVideos() {
  const { value, fetchedAt } = await cached("videos", 20 * 60 * 1000, async () => {
    const results = await Promise.allSettled([
      fetchNasaVideos("earth", 5),
      fetchNasaVideos("artemis", 4),
      fetchCommonsVideos("news", 5),
      fetchCommonsVideos("climate", 4),
    ]);

    /** @type {VideoItem[]} */
    const videos = [];
    for (const result of results) {
      if (result.status === "fulfilled") videos.push(...result.value);
    }

    // Resolve a few NASA manifests up front so the first cards can play inline.
    const nasa = videos.filter((video) => video.provider === "NASA" && !video.src).slice(0, 4);
    await Promise.all(
      nasa.map(async (video) => {
        try {
          video.src = await resolveNasaVideo(/** @type {any} */ (video).manifest);
        } catch {
          video.src = "";
        }
      }),
    );

    return videos.filter((video) => video.thumb);
  });

  return { videos: value, fetchedAt };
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
/* Aggregation helpers                                                        */
/* -------------------------------------------------------------------------- */

/**
 * @template T
 * @param {PromiseSettledResult<{ articles: T[], fetchedAt: number }>} result
 */
export function settled(result) {
  if (result.status === "fulfilled") {
    return { articles: result.value.articles, fetchedAt: result.value.fetchedAt, error: "" };
  }
  return {
    articles: /** @type {T[]} */ ([]),
    fetchedAt: 0,
    error: result.reason instanceof Error ? result.reason.message : "Feed unavailable",
  };
}

/**
 * Round-robin merge so no single source dominates the top of a section.
 * @param {Article[][]} groups
 */
export function interleave(groups) {
  const seen = new Set();
  const out = [];
  const longest = Math.max(0, ...groups.map((group) => group.length));
  for (let i = 0; i < longest; i += 1) {
    for (const group of groups) {
      const article = group[i];
      if (!article) continue;
      const key = article.url || article.title;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(article);
    }
  }
  return out;
}

/**
 * De-duplicate by URL *and* by headline, so the same story carried by two desks
 * appears once.
 * @param {Article[]} articles
 */
export function dedupe(articles) {
  const seenUrls = new Set();
  const seenTitles = new Set();
  const out = [];
  for (const article of articles) {
    const urlKey = (article.url || "").split("?")[0];
    const titleKey = article.title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    if (seenUrls.has(urlKey) || (titleKey.length > 24 && seenTitles.has(titleKey))) continue;
    seenUrls.add(urlKey);
    seenTitles.add(titleKey);
    out.push(article);
  }
  return out;
}

/**
 * Every desk, built from several publishers at once.
 *
 * Returns `failures` describing the desks that did not answer at all, so the UI
 * can tell "nothing published right now" apart from "the feeds did not load".
 * @param {string} slug
 */
export async function fetchSection(slug) {
  const feeds = SECTION_FEEDS[slug] ?? SECTION_FEEDS.world;

  /** @type {Promise<{ articles: Article[] }>[]} */
  const tasks = feeds.map((key) => fetchRss(key, slug));

  if (slug === "science") tasks.push(fetchSpaceNews(14));
  if (slug === "technology") tasks.push(fetchHackerNews(10), fetchDevTo(10));

  const results = await Promise.allSettled(tasks);

  /** @type {Article[][]} */
  const groups = [];
  const reasons = new Set();
  for (const result of results) {
    if (result.status === "fulfilled" && result.value.articles.length > 0) {
      groups.push(result.value.articles);
    } else if (result.status === "rejected") {
      const message = result.reason instanceof Error ? result.reason.message : String(result.reason);
      reasons.add(summariseFailure(message));
    }
  }

  const failures = results.length - groups.length;
  let articles = dedupe(interleave(groups));

  // The global wire tops the desk up when the publishers are thin — but it must
  // never be *awaited into* the critical path. GDELT throttles hard and can sit
  // on a connection for its whole timeout; before this, a quiet desk waited on
  // it before rendering anything at all.
  //
  // It is started here and resolved by `fetchSectionWire`, so the reader sees
  // the desk immediately and the wire joins it when (if) it arrives.
  const needsWire = articles.length < 18;

  return {
    articles,
    failures,
    total: results.length,
    // Why the desk is short, in words a page can show.
    reasons: [...reasons],
    needsWire,
  };
}

/**
 * Turn a transport error into something a reader can act on.
 * @param {string} message
 */
export function summariseFailure(message = "") {
  if (/429|rate limit/i.test(message)) return "The feed bridge is rate limiting requests.";
  if (/abort|timeout|deadline/i.test(message)) return "The feed bridge timed out.";
  if (/50[234]|no feed|failed to fetch/i.test(message)) return "The feed bridge could not be reached.";
  return message || "A desk did not respond.";
}

/**
 * The wire top-up for a short section, fetched *after* the page has rendered.
 * @param {string} slug
 */
export async function fetchSectionWire(slug) {
  const wire = await fetchGdelt({ section: slug, limit: 40, timespan: "2d" });
  return wire.articles;
}

/**
 * The front page's "wire" column.
 *
 * GDELT used to own this column on its own, but it throttles aggressively and
 * every failure left the column claiming there was no news. It is now one of
 * several desks, so the column is full from wire copy even when the index is
 * quiet or busy.
 */
export async function fetchMixedWire(limit = 30) {
  const desks = /** @type {(keyof typeof FEEDS)[]} */ ([
    "bbcWorld",
    "nprNews",
    "aljazeera",
    "france24",
    "dwAll",
    "guardianWorld",
    "bbcPolitics",
    "bbcBusiness",
  ]);

  const results = await Promise.allSettled([
    ...desks.map((key) => fetchRss(key, "world")),
    fetchGdelt({ limit }),
  ]);

  /** @type {Article[][]} */
  const groups = [];
  let failures = 0;
  for (const result of results) {
    if (result.status === "fulfilled" && result.value.articles.length) groups.push(result.value.articles);
    else failures += 1;
  }

  if (!groups.length) throw new Error("The wire desks did not respond");

  return {
    articles: dedupe(interleave(groups)).slice(0, limit),
    failures,
    total: results.length,
    fetchedAt: Date.now(),
  };
}

/* -------------------------------------------------------------------------- */
/* Home feed                                                                  */
/* -------------------------------------------------------------------------- */

export async function fetchHomeFeed() {
  const [world, bbcWorld, wire, space, spaceVideos, hackerNews, devto, markets, politics, business, technology] =
    await Promise.allSettled([
      fetchRss("guardianWorld", "world"),
      fetchRss("bbcWorld", "world"),
      fetchMixedWire(30),
      fetchSpaceNews(9),
      fetchVideos(),
      fetchHackerNews(8),
      fetchDevTo(8),
      fetchMarkets(),
      fetchRss("guardianPolitics", "politics"),
      fetchRss("guardianBusiness", "business"),
      fetchRss("guardianTech", "technology"),
    ]);

  const worldMerged = settled(world);
  const bbcMerged = settled(bbcWorld);
  const videosMerged = settled(/** @type {any} */ (spaceVideos));
  const devtoMerged = settled(devto);

  return {
    world: {
      ...worldMerged,
      articles: dedupe(interleave([worldMerged.articles, bbcMerged.articles])).sort(
        (a, b) => b.publishedAt - a.publishedAt,
      ),
    },
    wire: settled(wire),
    space: {
      ...settled(space),
      articles: dedupe(settled(space).articles).sort((a, b) => b.publishedAt - a.publishedAt),
    },
    videos: {
      videos: /** @type {VideoItem[]} */ (videosMerged.articles ?? []),
      fetchedAt: videosMerged.fetchedAt,
      error: videosMerged.error,
    },
    hackerNews: settled(hackerNews),
    devto: devtoMerged,
    markets: settled(markets),
    politics: settled(politics),
    business: settled(business),
    technology: {
      ...settled(technology),
      articles: dedupe(interleave([settled(technology).articles, devtoMerged.articles])).sort(
        (a, b) => b.publishedAt - a.publishedAt,
      ),
    },
    fetchedAt: Date.now(),
  };
}

/* -------------------------------------------------------------------------- */
/* Latest — every desk at once                                                */
/* -------------------------------------------------------------------------- */

const LATEST_DESKS = /** @type {string[]} */ ([
  "world",
  "politics",
  "business",
  "technology",
  "science",
  "sport",
  "culture",
  "environment",
]);

/**
 * A chronological view across every desk, for the "Latest" page.
 * @param {number} [perDesk]
 */
export async function fetchLatest(perDesk = 12) {
  const results = await Promise.allSettled(LATEST_DESKS.map((slug) => fetchSection(slug)));

  /** @type {Article[][]} */
  const groups = [];
  /** @type {Set<string>} */
  const reasons = new Set();
  let failures = 0;
  for (const result of results) {
    if (result.status === "fulfilled" && result.value.articles.length) {
      groups.push(result.value.articles.slice(0, perDesk));
    } else {
      failures += 1;
      if (result.status === "rejected") {
        reasons.add(
          summariseFailure(
            result.reason instanceof Error ? result.reason.message : String(result.reason),
          ),
        );
      }
    }
  }

  // Report the real cause. "The desks did not respond" hid a dead bridge for
  // months, because every desk failed for the same reason and said nothing.
  if (!groups.length) throw new Error([...reasons][0] ?? "The desks did not respond");

  return {
    articles: dedupe(interleave(groups)).sort((a, b) => b.publishedAt - a.publishedAt),
    failures,
    total: results.length,
    reasons: [...reasons],
    fetchedAt: Date.now(),
  };
}

/* -------------------------------------------------------------------------- */
/* Search                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * Live search across the global wire, community writing and discussion.
 * @param {string} query
 */
export async function searchNews(query) {
  const trimmed = query.trim();
  if (!trimmed) return { articles: [], errors: [] };

  const lower = trimmed.toLowerCase();
  const [wire, hackerNews, devto] = await Promise.allSettled([
    fetchGdelt({ query: trimmed, limit: 40, timespan: "1w", section: "search" }),
    fetchHackerNews(10),
    fetchDevTo(30),
  ]);

  /** @type {Article[]} */
  const articles = [];
  /** @type {string[]} */
  const errors = [];

  if (wire.status === "fulfilled") articles.push(...wire.value.articles);
  else errors.push("The wire is busy — try again in a moment.");

  if (hackerNews.status === "fulfilled") {
    articles.push(
      ...hackerNews.value.articles.filter((article) =>
        `${article.title} ${article.domain}`.toLowerCase().includes(lower),
      ),
    );
  }

  if (devto.status === "fulfilled") {
    articles.push(
      ...devto.value.articles.filter((article) =>
        `${article.title} ${article.summary} ${article.tags.join(" ")}`.toLowerCase().includes(lower),
      ),
    );
  }

  return {
    articles: dedupe(articles).sort((a, b) => b.publishedAt - a.publishedAt),
    errors,
  };
}

export { FEEDS, SECTION_FEEDS };
