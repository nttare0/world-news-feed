/**
 * Live news, video and reference data.
 *
 * Every endpoint here is a free, key-less, public API (all listed on
 * github.com/public-apis/public-apis). Each provider is isolated so one outage
 * never blanks the page.
 *
 * Headlines  — The Guardian RSS, BBC RSS, Al Jazeera RSS, NASA RSS (via rss2json),
 *              GDELT DOC 2.0, Spaceflight News v4, Hacker News (Algolia), DEV.to
 * Video      — NASA Images & Video library, Wikimedia Commons video
 * Reference  — open.er-api.com exchange rates
 */

import { articleIdFromUrl, domainLabel, stripHtml, toTimestamp, truncate } from "./format.js";

const CACHE_PREFIX = "ubuntu-news:v1:";
const DEFAULT_TTL = 5 * 60 * 1000;

/** @type {Map<string, { at: number, ttl: number, value: unknown }>} */
const memory = new Map();

/* -------------------------------------------------------------------------- */
/* Transport                                                                  */
/* -------------------------------------------------------------------------- */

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
 */
async function cached(key, ttl, loader) {
  const now = Date.now();
  const hit = memory.get(key);
  if (hit && now - hit.at < hit.ttl) {
    return { value: /** @type {T} */ (hit.value), fetchedAt: hit.at };
  }

  const storageKey = CACHE_PREFIX + key;
  try {
    const raw = sessionStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (now - parsed.at < ttl) {
        memory.set(key, { at: parsed.at, ttl, value: parsed.value });
        return { value: /** @type {T} */ (parsed.value), fetchedAt: parsed.at };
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
  return { value, fetchedAt: now };
}

/* -------------------------------------------------------------------------- */
/* Normalisation                                                              */
/* -------------------------------------------------------------------------- */

/**
 * @typedef {object} Article
 * @property {string} id
 * @property {string} title
 * @property {string} url
 * @property {string} source
 * @property {string} domain
 * @property {string} section
 * @property {number} publishedAt
 * @property {string} image
 * @property {string} summary
 * @property {string} author
 * @property {string} kind
 * @property {number} points
 * @property {number} comments
 * @property {string} country
 * @property {string} language
 * @property {string[]} tags
 * @property {number} readingTime
 * @property {string} media       — "video" when the item is a video story
 * @property {string} videoUrl
 * @property {number} duration
 */

/**
 * @param {Partial<Article> & { title: string, url: string }} input
 * @returns {Article}
 */
function normalise(input) {
  const url = input.url;
  return {
    id: articleIdFromUrl(url),
    title: stripHtml(input.title),
    url,
    source: input.source ?? "News index",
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
    tags: input.tags ?? [],
    readingTime: input.readingTime ?? 0,
    media: input.media ?? "article",
    videoUrl: input.videoUrl ?? "",
    duration: input.duration ?? 0,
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

/**
 * Guardian CDN URLs are signed (`s=`); rewriting any parameter — including
 * `width=` — invalidates the signature and the CDN answers 403, which is what
 * made story images disappear. The feed also only ships 140px thumbnails, so
 * Guardian stories are treated as "no usable image" and get a licensed photo
 * from the media APIs instead.
 * @param {string} url
 */
function guardianImage() {
  return "";
}

/**
 * BBC serves plain path-sized images (`/ace/standard/240/…`), which can be
 * requested larger without breaking anything.
 * @param {string} url
 */
function bbcImage(url = "") {
  if (!url) return "";
  return url.replace(/\/ace\/(standard|ws)\/\d+\//, "/ace/$1/1024/");
}

/** Reject images too small to survive a card. */
export function isUsableImage(url = "") {
  return Boolean(url) && !/\/standard\/240\//.test(url) && !/[?&]width=1[0-9]{2}\b/.test(url);
}

/* -------------------------------------------------------------------------- */
/* RSS via rss2json (CORS bridge for publisher feeds)                         */
/* -------------------------------------------------------------------------- */

/** @type {Record<string, { url: string, source: string, domain: string, image?: (u: string) => string }>} */
const RSS_FEEDS = {
  guardianWorld: { url: "https://www.theguardian.com/world/rss", source: "Guardian", domain: "theguardian.com", image: guardianImage },
  guardianPolitics: { url: "https://www.theguardian.com/politics/rss", source: "Guardian", domain: "theguardian.com", image: guardianImage },
  guardianBusiness: { url: "https://www.theguardian.com/business/rss", source: "Guardian", domain: "theguardian.com", image: guardianImage },
  guardianTech: { url: "https://www.theguardian.com/technology/rss", source: "Guardian", domain: "theguardian.com", image: guardianImage },
  guardianScience: { url: "https://www.theguardian.com/science/rss", source: "Guardian", domain: "theguardian.com", image: guardianImage },
  guardianSport: { url: "https://www.theguardian.com/sport/rss", source: "Guardian", domain: "theguardian.com", image: guardianImage },
  guardianCulture: { url: "https://www.theguardian.com/culture/rss", source: "Guardian", domain: "theguardian.com", image: guardianImage },
  guardianEnvironment: { url: "https://www.theguardian.com/environment/rss", source: "Guardian", domain: "theguardian.com", image: guardianImage },
  bbcWorld: { url: "https://feeds.bbci.co.uk/news/world/rss.xml", source: "BBC", domain: "bbc.co.uk", image: bbcImage },
  bbcPolitics: { url: "https://feeds.bbci.co.uk/news/politics/rss.xml", source: "BBC", domain: "bbc.co.uk", image: bbcImage },
  bbcBusiness: { url: "https://feeds.bbci.co.uk/news/business/rss.xml", source: "BBC", domain: "bbc.co.uk", image: bbcImage },
  bbcTech: { url: "https://feeds.bbci.co.uk/news/technology/rss.xml", source: "BBC", domain: "bbc.co.uk", image: bbcImage },
  bbcScience: { url: "https://feeds.bbci.co.uk/news/science_and_environment/rss.xml", source: "BBC", domain: "bbc.co.uk", image: bbcImage },
  bbcSport: { url: "https://feeds.bbci.co.uk/sport/rss.xml", source: "BBC", domain: "bbc.co.uk", image: bbcImage },
  bbcCulture: { url: "https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml", source: "BBC", domain: "bbc.co.uk", image: bbcImage },
  aljazeera: { url: "https://www.aljazeera.com/xml/rss/all.xml", source: "Al Jazeera", domain: "aljazeera.com" },
  nasa: { url: "https://www.nasa.gov/feed/", source: "NASA", domain: "nasa.gov" },
};

/**
 * Read one publisher RSS feed through the JSON bridge.
 * @param {keyof typeof RSS_FEEDS} key
 * @param {string} section
 */
export async function fetchRss(key, section = "world") {
  const feed = RSS_FEEDS[key];
  if (!feed) throw new Error(`Unknown feed: ${key}`);

  const { value, fetchedAt } = await cached(`rss:${key}`, DEFAULT_TTL, async () => {
    const bridge = `https://api.rss2json.com/v1/api.json?count=25&rss_url=${encodeURIComponent(feed.url)}`;
    const payload = await jsonFetch(bridge);
    if (payload?.status !== "ok" || !Array.isArray(payload.items)) {
      throw new Error(payload?.message ?? "Feed unavailable");
    }
    return payload.items
      .map((/** @type {any} */ item) =>
        normalise({
          title: item.title,
          url: item.link,
          source: feed.source,
          domain: feed.domain,
          section,
          publishedAt: item.pubDate,
          image: feed.image ? feed.image(item.thumbnail || item.enclosure?.thumbnail || item.enclosure?.link || "") : item.thumbnail || "",
          summary: item.description || item.content || "",
          author: item.author?.replace(/^theguardian\.com$/i, "") ?? "",
          kind: "press",
          tags: Array.isArray(item.categories) ? item.categories.slice(0, 4) : [],
        }),
      )
      .filter((/** @type {Article} */ a) => a.title && a.url);
  });

  return { articles: value, fetchedAt };
}

/**
 * Section → the set of feeds that contribute to it. Several sources per desk,
 * so every section is populated even if one publisher is down.
 * @type {Record<string, (keyof typeof RSS_FEEDS)[]>}
 */
const SECTION_FEEDS = {
  world: ["guardianWorld", "bbcWorld", "aljazeera"],
  politics: ["guardianPolitics", "bbcPolitics", "aljazeera"],
  business: ["guardianBusiness", "bbcBusiness", "aljazeera"],
  technology: ["guardianTech", "bbcTech"],
  science: ["guardianScience", "bbcScience", "nasa"],
  sport: ["guardianSport", "bbcSport"],
  culture: ["guardianCulture", "bbcCulture", "aljazeera"],
  environment: ["guardianEnvironment", "bbcScience", "nasa"],
};

/** Legacy named helper kept for the home page. */
export const fetchGuardian = (/** @type {string} */ section = "world") => {
  const map = /** @type {Record<string, keyof typeof RSS_FEEDS>} */ ({
    world: "guardianWorld",
    politics: "guardianPolitics",
    business: "guardianBusiness",
    technology: "guardianTech",
    science: "guardianScience",
    sport: "guardianSport",
    culture: "guardianCulture",
    environment: "guardianEnvironment",
  });
  return fetchRss(map[section] ?? "guardianWorld", section);
};

/* -------------------------------------------------------------------------- */
/* GDELT DOC 2.0 — global wire                                                */
/* -------------------------------------------------------------------------- */

/**
 * @param {{ query?: string, section?: string, limit?: number, timespan?: string }} [options]
 */
export async function fetchGdelt({ query = "", section = "world", limit = 24, timespan = "1d" } = {}) {
  const terms = query
    ? `"${query}"`
    : "(breaking OR announces OR summit OR crisis OR election OR agreement)";
  const params = new URLSearchParams({
    query: `${terms} sourcelang:english`,
    mode: "artlist",
    format: "json",
    maxrecords: String(limit),
    timespan,
    sort: query ? "hybridrel" : "datedesc",
  });

  const { value, fetchedAt } = await cached(
    `gdelt:${section}:${query}:${limit}`,
    3 * 60 * 1000,
    async () => {
      const payload = await jsonFetch(`https://api.gdeltproject.org/api/v2/doc/doc?${params}`);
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
            image: item.socialimage ?? "",
            summary: "",
            kind: "wire",
            country: item.sourcecountry ?? "",
            language: item.language ?? "English",
          }),
        )
        .filter((/** @type {Article} */ a) => a.title && a.url)
        .sort((/** @type {Article} */ a, /** @type {Article} */ b) => b.publishedAt - a.publishedAt);
    },
  );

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
        image: item.image_url ?? "",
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
        image: item.cover_image || item.social_image || "",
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
      description: truncate(stripHtml(data.description ?? ""), 220),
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
        credit: stripHtml(info.extmetadata?.Artist?.value ?? "Wikimedia Commons"),
        license: stripHtml(info.extmetadata?.LicenseShortName?.value ?? "CC"),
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
 * Every desk, built from several providers at once.
 * @param {string} slug
 */
export async function fetchSection(slug) {
  /** @type {any[]} */
  const tasks = [];

  const feeds = SECTION_FEEDS[slug] ?? SECTION_FEEDS.world;
  for (const key of feeds) tasks.push(fetchRss(key, slug));

  tasks.push(
    fetchGdelt({
      section: slug,
      query: sectionQuery(slug),
      limit: 30,
      timespan: slug === "sport" || slug === "culture" ? "2d" : "1d",
    }),
  );

  if (slug === "science") tasks.push(fetchSpaceNews(14));
  if (slug === "technology") tasks.push(fetchHackerNews(10), fetchDevTo(10));

  const results = await Promise.allSettled(tasks);
  const groups = results
    .filter((result) => result.status === "fulfilled")
    .map((result) => /** @type {PromiseFulfilledResult<{ articles: Article[] }>} */ (result).value.articles);

  const errors = results
    .filter((result) => result.status === "rejected")
    .map(() => "source unavailable");

  const articles = interleave(groups).sort((a, b) => b.publishedAt - a.publishedAt);
  return { articles, errors };
}

/** @param {string} slug */
function sectionQuery(slug) {
  const queries = {
    world: "diplomacy OR conflict OR summit",
    politics: "election OR parliament OR government",
    business: "economy OR markets OR inflation",
    technology: "technology OR artificial intelligence OR chips",
    science: "research OR discovery OR spaceflight",
    sport: "match OR tournament OR championship",
    culture: "film OR music OR exhibition",
    environment: "climate OR emissions OR wildlife",
  };
  return queries[/** @type {keyof queries} */ (slug)] ?? "";
}

/* -------------------------------------------------------------------------- */
/* Home feed                                                                  */
/* -------------------------------------------------------------------------- */

export async function fetchHomeFeed() {
  const [world, bbcWorld, wire, space, spaceVideos, hackerNews, devto, markets, politics, business, technology] =
    await Promise.allSettled([
      fetchRss("guardianWorld", "world"),
      fetchRss("bbcWorld", "world"),
      fetchGdelt({ limit: 30 }),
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

  return {
    world: {
      ...worldMerged,
      articles: interleave([worldMerged.articles, bbcMerged.articles]),
    },
    wire: settled(wire),
    space: settled(space),
    videos: {
      videos: /** @type {VideoItem[]} */ (videosMerged.articles ?? []),
      fetchedAt: videosMerged.fetchedAt,
      error: videosMerged.error,
    },
    hackerNews: settled(hackerNews),
    devto: settled(devto),
    markets: settled(markets),
    politics: settled(politics),
    business: settled(business),
    technology: {
      ...settled(technology),
      articles: interleave([settled(technology).articles, settled(devto).articles]),
    },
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
  const results = await Promise.allSettled([
    fetchGdelt({ query: trimmed, limit: 40, timespan: "1w", section: "search" }).then(
      ({ articles }) => ({
        articles: articles.filter(
          (article) =>
            /[a-z]/i.test(article.title) &&
            !/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/.test(article.title),
        ),
      }),
    ),
    fetchHackerNews(10).then(({ articles }) => ({
      articles: articles.filter((article) =>
        `${article.title} ${article.domain}`.toLowerCase().includes(lower),
      ),
    })),
    fetchDevTo(30).then(({ articles }) => ({
      articles: articles.filter((article) =>
        `${article.title} ${article.summary} ${article.tags.join(" ")}`.toLowerCase().includes(lower),
      ),
    })),
  ]);

  /** @type {Article[]} */
  const articles = [];
  const errors = [];
  for (const result of results) {
    if (result.status === "fulfilled") articles.push(...result.value.articles);
    else errors.push("A source did not respond");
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

export { RSS_FEEDS, SECTION_FEEDS };
