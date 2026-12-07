/**
 * Reactive wrappers around the news API.
 * Each screen gets a small $state container so components stay declarative.
 */

import {
  fetchHomeFeed,
  fetchSection,
  fetchSectionWire,
  fetchLatest,
  fetchVideos,
  fetchDevTo,
  searchNews,
  resolveNasaVideo,
  dedupe,
  interleave,
} from "$lib/news/api.js";

/* -------------------------------------------------------------------------- */
/* Article lookup cache                                                       */
/* -------------------------------------------------------------------------- */

const LOOKUP_KEY = "ubuntu-news:v2:articles";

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
    const trimmed = Object.fromEntries([...lookup.entries()].slice(-400));
    sessionStorage.setItem(LOOKUP_KEY, JSON.stringify(trimmed));
  } catch {
    /* ignore */
  }
}

/** @param {string} id */
export function getArticle(id) {
  return lookup.get(id) ?? null;
}

/** All cached articles, newest first. */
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
      ...feed.devto.articles,
      ...feed.politics.articles,
      ...feed.business.articles,
      ...feed.technology.articles,
    ]);
    return feed;
  });
  return { state, reload: load };
}

/* -------------------------------------------------------------------------- */
/* Section feed — several publishers per desk                                 */
/* -------------------------------------------------------------------------- */

/**
 * @param {string} slug
 */
export function createSectionFeed(slug) {
  const { state, load } = createResource(async () => {
    const data = await fetchSection(slug);

    // A section's discussion column is community writing (technology) or the
    // busiest community posts as a fallback elsewhere.
    let discussion = [];
    if (slug === "technology" || slug === "science") {
      try {
        const dev = await fetchDevTo(6);
        discussion = dev.articles;
      } catch {
        discussion = [];
      }
    }

    rememberArticles(data.articles);
    return {
      articles: data.articles.filter((article) => article.kind !== "hn" && article.kind !== "dev"),
      discussion,
      failures: data.failures,
      sources: data.total,
      reasons: data.reasons ?? [],
      needsWire: Boolean(data.needsWire),
      wired: false,
      errors: data.failures ? ["source unavailable"] : [],
    };
  });

  // Second pass: a thin desk asks the global wire for a top-up, and the copy
  // already on screen stays put while it arrives. This is a separate, later
  // step on purpose — see the note in `fetchSection`.
  let wireToken = 0;
  $effect(() => {
    const data = state.data;
    if (!data || !data.needsWire || data.wired) return;
    const token = ++wireToken;
    fetchSectionWire(slug)
      .then((extra) => {
        if (token !== wireToken || !extra.length) return;
        const current = state.data;
        if (!current) return;
        const merged = dedupe([...current.articles, ...extra]).sort(
          (a, b) => b.publishedAt - a.publishedAt,
        );
        rememberArticles(merged);
        state.data = { ...current, articles: merged, wired: true };
      })
      .catch(() => {
        if (token === wireToken && state.data) state.data = { ...state.data, wired: true };
      });
  });

  return { state, reload: load };
}

/* -------------------------------------------------------------------------- */
/* Latest — every desk, newest first                                          */
/* -------------------------------------------------------------------------- */

export function createLatestFeed() {
  const { state, load } = createResource(async () => {
    const data = await fetchLatest();
    rememberArticles(data.articles);
    return data;
  });
  return { state, reload: load };
}

/* -------------------------------------------------------------------------- */
/* Video feed                                                                 */
/* -------------------------------------------------------------------------- */

export function createVideoFeed() {
  const { state, load } = createResource(async () => {
    const { videos } = await fetchVideos();
    rememberArticles(
      videos.map((video) => ({
        ...video,
        id: video.id,
        kind: "video",
        media: "video",
        section: video.section,
        image: video.thumb,
        summary: video.description,
        author: video.credit,
        videoUrl: video.src,
        publishedAt: video.publishedAt || Date.now(),
      })),
    );
    return videos;
  });

  return { state, reload: load };
}

/**
 * Lazily resolve a NASA video's MP4 when the reader hits play.
 * @param {any} video
 */
export async function playableSource(video) {
  if (video.src) return video.src;
  if (!video.manifest) return "";
  try {
    const src = await resolveNasaVideo(video.manifest);
    video.src = src;
    return src;
  } catch {
    return "";
  }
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
