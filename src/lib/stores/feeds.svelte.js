/**
 * Reactive wrappers around the news API.
 * Each screen gets a small $state container so components stay declarative.
 */

import { fetchHomeFeed, fetchGuardian, fetchSpaceNews, fetchHackerNews, searchNews, fetchGdelt } from "$lib/news/api.js";

/* -------------------------------------------------------------------------- */
/* Article lookup cache                                                       */
/* -------------------------------------------------------------------------- */

const LOOKUP_KEY = "ubuntu-news:v1:articles";

/** @type {Map<string, any>} */
const lookup = new Map();

function hydrateLookup() {
  try {
    const raw = sessionStorage.getItem(LOOKUP_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    for (const [id, article] of Object.entries(parsed)) lookup.set(id, article);
  } catch {
    /* ignore */
  }
}

hydrateLookup();

/** Remember articles so /article/:id resolves after navigation. */
export function rememberArticles(articles = []) {
  let changed = false;
  for (const article of articles) {
    if (article?.id && !lookup.has(article.id)) {
      lookup.set(article.id, article);
      changed = true;
    }
  }
  if (!changed) return;
  try {
    const trimmed = Object.fromEntries([...lookup.entries()].slice(-300));
    sessionStorage.setItem(LOOKUP_KEY, JSON.stringify(trimmed));
  } catch {
    /* ignore */
  }
}

/** @param {string} id */
export function getArticle(id) {
  return lookup.get(id) ?? null;
}

/** All cached articles, newest first — used by the Latest page while it loads. */
export function cachedArticles() {
  return [...lookup.values()].sort((a, b) => b.publishedAt - a.publishedAt);
}

/* -------------------------------------------------------------------------- */
/* Generic async resource                                                     */
/* -------------------------------------------------------------------------- */

/**
 * @template T
 * @param {() => Promise<T>} loader
 */
export function createResource(loader) {
  const state = $state({
    /** @type {T | null} */ data: null,
    loading: true,
    error: "",
    updatedAt: 0,
  });

  let inFlight = 0;

  async function load() {
    const ticket = ++inFlight;
    state.loading = true;
    try {
      const data = await loader();
      if (ticket !== inFlight) return;
      state.data = data;
      state.error = "";
      state.updatedAt = Date.now();
    } catch (error) {
      if (ticket !== inFlight) return;
      state.error = error instanceof Error ? error.message : "Something went wrong";
    } finally {
      if (ticket === inFlight) state.loading = false;
    }
  }

  load();
  return { state, load };
}

/* -------------------------------------------------------------------------- */
/* Home feed                                                                  */
/* -------------------------------------------------------------------------- */

export function createHomeFeed() {
  const { state, load } = createResource(async () => {
    const feed = await fetchHomeFeed();
    rememberArticles([
      ...feed.world.articles,
      ...feed.wire.articles,
      ...feed.space.articles,
      ...feed.hackerNews.articles,
      ...feed.politics.articles,
      ...feed.business.articles,
      ...feed.technology.articles,
    ]);
    return feed;
  });
  return { state, reload: load };
}

/* -------------------------------------------------------------------------- */
/* Section feed                                                               */
/* -------------------------------------------------------------------------- */

/**
 * @param {string} slug
 */
export function createSectionFeed(slug) {
  const { state, load } = createResource(async () => {
    const [primary, wire, extra] = await Promise.allSettled(
      slug === "science"
        ? [fetchSpaceNews(18), fetchGuardian("science"), fetchHackerNews(6)]
        : [fetchGuardian(slug), fetchGdelt({ section: slug, query: sectionQuery(slug), limit: 30 }), fetchHackerNews(6)],
    );

    /** @type {any[]} */
    let articles = [];
    /** @type {string[]} */
    const errors = [];

    if (primary.status === "fulfilled") {
      articles = [...primary.value.articles];
    } else {
      errors.push(primary.reason instanceof Error ? primary.reason.message : "Primary feed failed");
    }

    if (wire?.status === "fulfilled") {
      articles = [...articles, ...wire.value.articles];
    } else if (wire?.status === "rejected") {
      errors.push("Global wire unavailable");
    }

    rememberArticles(articles);

    const seen = new Set();
    const deduped = articles.filter((article) => {
      const key = article.url || article.title;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    return {
      articles,
      deduped: deduped.filter((article) => article.kind !== "hn"),
      discussion: extra.status === "fulfilled" ? extra.value.articles : [],
      errors,
    };
  });

  return { state, reload: load };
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
/* Search                                                                     */
/* -------------------------------------------------------------------------- */

/** @param {string} query */
export function createSearch(query) {
  const { state, load } = createResource(async () => {
    if (!query.trim()) return { articles: [], errors: [], query };
    const result = await searchNews(query);
    rememberArticles(result.articles);
    return { ...result, query };
  });
  return { state, reload: load };
}
