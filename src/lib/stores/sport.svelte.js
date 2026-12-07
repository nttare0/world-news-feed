/**
 * Reactive wrappers around the sport API.
 *
 * Each board is its own resource so the page can render a scoreboard without
 * waiting for the table, and a single failing board never empties the page.
 */

import {
  COMPETITIONS,
  competition,
  fetchMatch,
  fetchOlbMatches,
  fetchOlbTable,
  fetchScoreboard,
  fetchSportNews,
  fetchTable,
  fetchUpcoming,
  latencyGrade,
  measureLatency,
  summarise,
  LATENCY_TARGETS,
} from "$lib/sport/api.js";
import { createResource, rememberArticles } from "./feeds.svelte.js";
import { groupMatches } from "$lib/sport/group.js";

/* -------------------------------------------------------------------------- */
/* Competition selection                                                      */
/* -------------------------------------------------------------------------- */

const STORAGE_KEY = "ubuntu-news:sport:competition";

/** Remember the last competition so a reload returns to the same board. */
export function savedCompetition() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && COMPETITIONS.some((item) => item.slug === stored)) return stored;
  } catch {
    /* storage can be unavailable — fall through to the default */
  }
  return COMPETITIONS[0].slug;
}

/** @param {string} slug */
export function saveCompetition(slug) {
  try {
    localStorage.setItem(STORAGE_KEY, slug);
  } catch {
    /* ignore */
  }
}

/* -------------------------------------------------------------------------- */
/* Scoreboard — today plus anything live                                  */
/* -------------------------------------------------------------------------- */

/** @param {string} slug */
export function createScoreboard(slug) {
  const { state, load } = createResource(async () => {
    // Today's card, then a short window so upcoming fixtures are never empty.
    const [today, upcoming] = await Promise.allSettled([
      fetchScoreboard(slug),
      fetchUpcoming(slug, { days: 4 }),
    ]);

    /** @type {import("$lib/sport/api.js").Match[]} */
    const matches = [];
    const seen = new Set();
    for (const result of [today, upcoming]) {
      if (result.status !== "fulfilled") continue;
      for (const match of result.value.matches) {
        if (seen.has(match.id)) continue;
        seen.add(match.id);
        matches.push(match);
      }
    }

    if (!matches.length) {
      const reason = today.status === "rejected" ? today.reason : upcoming.status === "rejected" ? upcoming.reason : null;
      throw new Error(reason instanceof Error ? reason.message : "The scoreboard did not load");
    }

    return {
      league: today.status === "fulfilled" ? today.value.league : competition(slug),
      ...groupMatches(matches),
      all: matches.sort((a, b) => a.startsAt - b.startsAt),
      problems: [today, upcoming].filter((result) => result.status === "rejected").length,
      fetchedAt: Date.now(),
    };
  });

  return { state, reload: load };
}

/* -------------------------------------------------------------------------- */
/* Table                                                                      */
/* -------------------------------------------------------------------------- */

/** @param {string} slug */
export function createTable(slug) {
  const entry = competition(slug);

  const { state, load } = createResource(async () => {
    // The Bundesliga has a second provider, so both are read and compared.
    const primary = fetchTable(slug);
    const secondary = entry.olbId
      ? fetchOlbTable(entry.olbId).then((table) => ({ table, provider: "second" })).catch(() => null)
      : Promise.resolve(null);

    const [main, extra] = await Promise.allSettled([primary, secondary]);
    if (main.status === "rejected") throw main.reason;
    const alt = extra.status === "fulfilled" ? extra.value : null;
    return { ...main.value, secondary: alt?.table ?? null };
  });

  return { state, reload: load };
}

/* -------------------------------------------------------------------------- */
/* Match detail                                                               */
/* -------------------------------------------------------------------------- */

/**
 * @param {string} slug
 * @param {string} eventId
 * @param {import("$lib/sport/api.js").Match | null} [known]
 */
export function createMatch(slug, eventId, known = null) {
  const { state, load } = createResource(async () => {
    const detail = await fetchMatch(slug, eventId);
    // The scoreline lives on the scoreboard payload; keep it if we already have it.
    const scoreboard = await fetchUpcoming(slug, { days: 4 }).catch(() => null);
    const match = scoreboard?.matches.find((item) => item.id === eventId) ?? known;
    return { ...detail, match };
  });

  return { state, reload: load };
}

/* -------------------------------------------------------------------------- */
/* Competition news                                                           */
/* -------------------------------------------------------------------------- */

/** @param {string} slug */
export function createSportNews(slug) {
  const { state, load } = createResource(async () => {
    const feed = await fetchSportNews(slug, 8);
    rememberArticles(feed.articles);
    return feed;
  });

  return { state, reload: load };
}

/* -------------------------------------------------------------------------- */
/* Latency                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Probe every provider the sport desk uses and summarise the round trip.
 * Samples run in parallel per target so the whole check finishes in about one
 * slow request, not six.
 */
export function createLatency(samples = 3) {
  const { state, load } = createResource(async () => {
    const results = await Promise.all(
      LATENCY_TARGETS.map(async (target) => {
        const measured = await measureLatency(target.url, { samples });
        const stats = summarise(measured.timings);
        return {
          label: target.label,
          stats,
          grade: latencyGrade(stats?.median ?? 0),
          errors: measured.errors.length,
          lastError: measured.errors[0] ?? "",
          bytes: measured.bytes,
        };
      }),
    );

    const allTimings = results.flatMap((row) => (row.stats ? [row.stats.median] : []));
    const overall = summarise(allTimings);
    return { rows: results, overall, grade: latencyGrade(overall?.median ?? 0), sampledAt: Date.now() };
  });

  return { state, reload: load };
}
