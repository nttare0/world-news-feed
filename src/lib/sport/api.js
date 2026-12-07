/**
 * Sport data — fixtures, live scores, league tables, match detail and news.
 *
 * Two independent providers, so a desk never depends on one host:
 *
 *   1. ESPN's public JSON (`site.api.espn.com`). No key, no signup, and every
 *      read endpoint answers `Access-Control-Allow-Origin: *`, so the browser
 *      can call it directly. It is deliberately **never** put behind a proxy:
 *      ESPN's edge refuses proxied requests, which would turn a working feed
 *      into a silent failure.
 *   2. OpenLigaDB (`api.openligadb.de`) for German football: fixtures, tables
 *      and goal scorers, public-domain and key-less. Where the two overlap they
 *      agree line for line, which is what makes it a useful second opinion.
 *
 * Everything is normalised into the small shapes below so the UI never touches
 * a provider payload directly.
 */

import { jsonFetch } from "../news/api.js";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * @typedef {object} Team
 * @property {string} id
 * @property {string} name
 * @property {string} short
 * @property {string} abbr
 * @property {string} logo
 * @property {string} score     — "" until the match has one
 * @property {boolean} winner
 * @property {string} form      — last five results, e.g. "DLDLW"
 * @property {string} record    — e.g. "4-6-4"
 * @property {number} order
 * @property {string} color
 */

/**
 * @typedef {object} Match
 * @property {string} id
 * @property {number} startsAt
 * @property {string} league
 * @property {string} leagueSlug
 * @property {string} sport
 * @property {string} venue
 * @property {string} city
 * @property {string} attendance
 * @property {string} state       — "pre" | "in" | "post"
 * @property {string} status      — human label, e.g. "FT", "67'", "Postponed"
 * @property {string} statusName
 * @property {boolean} live
 * @property {boolean} completed
 * @property {Team} home
 * @property {Team} away
 * @property {string} detail      — broadcast or note, when published
 * @property {string} link
 * @property {{ scorers: Scorer[], cards: Card[], stats: StatRow[], leaders: Leader[] }} [extra]
 */

/**
 * @typedef {object} Scorer
 * @property {string} player
 * @property {string} minute
 * @property {string} team
 * @property {boolean} own
 * @property {boolean} penalty
 */

/**
 * @typedef {object} Card
 * @property {string} player
 * @property {string} minute
 * @property {string} team
 * @property {string} kind   — "yellow" | "red"
 */

/**
 * @typedef {object} StatRow
 * @property {string} label
 * @property {string} home
 * @property {string} away
 */

/**
 * @typedef {object} Leader
 * @property {string} title
 * @property {string} player
 * @property {string} value
 * @property {string} team
 */

/**
 * @typedef {object} TableRow
 * @property {number} rank
 * @property {Team} team
 * @property {string[]} cells   — GP, W, D, L, GF, GA, GD, Pts (per sport)
 * @property {string} points
 * @property {string} form
 * @property {string} note      — qualification / relegation zone
 * @property {string} noteColor
 */

/**
 * @typedef {object} Table
 * @property {string} title
 * @property {string[]} columns
 * @property {TableRow[]} rows
 */

/* -------------------------------------------------------------------------- */
/* Competition catalogue                                                      */
/* -------------------------------------------------------------------------- */

/**
 * `key` is the ESPN sport/league path; `slug` is the site's own stable name.
 * `olb` marks competitions OpenLigaDB also publishes.
 * @type {{ slug: string, name: string, short: string, sport: string, logo: string, provider: "espn"|"olb", olbId?: string, espn?: { sport: string, league: string }, note?: string }[]}
 */
export const COMPETITIONS = [
  {
    slug: "premier-league",
    name: "English Premier League",
    short: "Premier League",
    sport: "football",
    logo: "https://a.espncdn.com/i/leaguelogos/soccer/500/23.png",
    provider: "espn",
    espn: { sport: "soccer", league: "eng.1" },
  },
  {
    slug: "champions-league",
    name: "UEFA Champions League",
    short: "Champions League",
    sport: "football",
    logo: "https://a.espncdn.com/i/leaguelogos/soccer/500/2.png",
    provider: "espn",
    espn: { sport: "soccer", league: "uefa.champions" },
  },
  {
    slug: "la-liga",
    name: "Spanish LALIGA",
    short: "LALIGA",
    sport: "football",
    logo: "https://a.espncdn.com/i/leaguelogos/soccer/500/15.png",
    provider: "espn",
    espn: { sport: "soccer", league: "esp.1" },
  },
  {
    slug: "serie-a",
    name: "Italian Serie A",
    short: "Serie A",
    sport: "football",
    logo: "https://a.espncdn.com/i/leaguelogos/soccer/500/12.png",
    provider: "espn",
    espn: { sport: "soccer", league: "ita.1" },
  },
  {
    slug: "ligue-1",
    name: "French Ligue 1",
    short: "Ligue 1",
    sport: "football",
    logo: "https://a.espncdn.com/i/leaguelogos/soccer/500/9.png",
    provider: "espn",
    espn: { sport: "soccer", league: "fra.1" },
  },
  {
    slug: "bundesliga",
    name: "German Bundesliga",
    short: "Bundesliga",
    sport: "football",
    logo: "https://a.espncdn.com/i/leaguelogos/soccer/500/10.png",
    provider: "espn",
    espn: { sport: "soccer", league: "ger.1" },
    olbId: "bl1",
    note: "Two providers",
  },
  {
    slug: "south-african-premiership",
    name: "South African Premiership",
    short: "SA Premiership",
    sport: "football",
    logo: "https://a.espncdn.com/i/teamlogos/soccer/500/default-team-logo-500.png",
    provider: "espn",
    espn: { sport: "soccer", league: "rsa.1" },
  },
  {
    slug: "nba",
    name: "NBA",
    short: "NBA",
    sport: "basketball",
    logo: "https://a.espncdn.com/i/teamlogos/leagues/500/nba.png",
    provider: "espn",
    espn: { sport: "basketball", league: "nba" },
  },
];

/** @param {string} slug */
export function competition(slug) {
  return COMPETITIONS.find((item) => item.slug === slug) ?? COMPETITIONS[0];
}

const ESPN_BASE = "https://site.api.espn.com/apis/site/v2/sports";
const ESPN_CORE = "https://site.api.espn.com/apis/v2/sports";
const OLB_BASE = "https://api.openligadb.de";

/* -------------------------------------------------------------------------- */
/* Normalisers                                                                */
/* -------------------------------------------------------------------------- */

/** @param {string} [value] */
function httpsOrEmpty(value = "") {
  if (!value) return "";
  return /^https:\/\//i.test(value) ? value : String(value).replace(/^http:/, "https:");
}

/** ESPN publishes `color` without a leading hash. */
function hex(color = "") {
  return /^[0-9a-f]{3,8}$/i.test(color) ? `#${color}` : "";
}

/**
 * ESPN's competitor shape, shared by scoreboard and summary payloads.
 * @param {any} competitor
 * @returns {Team}
 */
export function readTeam(competitor) {
  const team = competitor?.team ?? {};
  const logos = Array.isArray(team.logos) ? team.logos : [];
  return {
    id: String(team.id ?? competitor?.id ?? ""),
    name: team.displayName || team.name || "Unknown",
    short: team.shortDisplayName || team.name || team.displayName || "",
    abbr: team.abbreviation || "",
    logo: httpsOrEmpty(team.logo || logos[0]?.href || ""),
    score: competitor?.score !== undefined && competitor.score !== "" ? String(competitor.score) : "",
    winner: Boolean(competitor?.winner),
    form: competitor?.form || "",
    record: competitor?.records?.[0]?.summary || "",
    order: Number(competitor?.order ?? 0),
    color: hex(team.color),
  };
}

/**
 * @param {any} event
 * @param {{ league?: string, leagueSlug?: string, sport?: string }} [context]
 * @returns {Match}
 */
export function readEvent(event, context = {}) {
  const comp = event?.competitions?.[0] ?? {};
  const status = comp.status ?? event?.status ?? {};
  const type = status.type ?? {};
  const competitors = Array.isArray(comp.competitors) ? comp.competitors : [];
  const home = competitors.find((item) => item.homeAway === "home") ?? competitors[0];
  const away = competitors.find((item) => item.homeAway === "away") ?? competitors[1];

  const state = String(type.state ?? "pre");

  return {
    id: String(event?.id ?? comp.id ?? ""),
    startsAt: Date.parse(event?.date ?? comp.date ?? "") || 0,
    league: context.league ?? "",
    leagueSlug: context.leagueSlug ?? "",
    sport: context.sport ?? "football",
    venue: comp.venue?.fullName || "",
    city: [comp.venue?.address?.city, comp.venue?.address?.country].filter(Boolean).join(", "),
    attendance: comp.attendance ? String(comp.attendance) : "",
    state,
    live: state === "in",
    completed: Boolean(type.completed),
    statusName: String(type.name ?? ""),
    status:
      state === "in"
        ? String(status.displayClock ?? type.shortDetail ?? "Live")
        : String(type.shortDetail ?? type.detail ?? type.description ?? "Scheduled"),
    home: readTeam(home ?? {}),
    away: readTeam(away ?? {}),
    detail: comp.broadcast || comp.broadcasts?.[0]?.names?.join(", ") || "",
    link: `https://www.espn.com/${componentPath(context)}/match/_/gameId/${event?.id ?? ""}`,
  };
}

/** @param {{ sport?: string, leagueSlug?: string }} context */
function componentPath(context = {}) {
  if (context.sport === "soccer") return "soccer";
  if (context.sport === "basketball") return "nba";
  return context.sport ?? "soccer";
}

/* -------------------------------------------------------------------------- */
/* ESPN scoreboards                                                           */
/* -------------------------------------------------------------------------- */

/**
 * Today's and nearby fixtures for a competition, including live and final
 * results. `dates` accepts ESPN's `YYYYMMDD` or `YYYYMMDD-YYYYMMDD` form.
 * @param {string} slug
 * @param {{ dates?: string }} [options]
 */
export async function fetchScoreboard(slug, { dates } = {}) {
  const entry = competition(slug);
  if (!entry.espn) throw new Error("No scoreboard for this competition");

  const params = new URLSearchParams();
  if (dates) params.set("dates", dates);
  const url = `${ESPN_BASE}/${entry.espn.sport}/${entry.espn.league}/scoreboard?${params}`;

  const payload = await jsonFetch(url, { timeout: 14000 });
  const events = Array.isArray(payload?.events) ? payload.events : [];

  const matches = events
    .map((event) =>
      readEvent(event, {
        league: payload?.leagues?.[0]?.name ?? entry.name,
        leagueSlug: entry.slug,
        sport: entry.sport,
      }),
    )
    .sort((a, b) => a.startsAt - b.startsAt);

  return {
    matches,
    league: {
      name: payload?.leagues?.[0]?.name ?? entry.name,
      season: payload?.leagues?.[0]?.season?.displayName ?? "",
      calendar: Array.isArray(payload?.leagues?.[0]?.calendar)
        ? payload.leagues[0].calendar
        : [],
    },
    day: payload?.day?.date ?? "",
  };
}

/**
 * A window of fixtures spread over several days, so "upcoming" is not limited to
 * whatever today happens to hold. Each date is one request; they run together.
 * @param {string} slug
 * @param {{ days?: number }} [options]
 */
export async function fetchUpcoming(slug, { days = 3 } = {}) {
  const dates = nextDates(days);
  const results = await Promise.allSettled(dates.map((date) => fetchScoreboard(slug, { dates: date })));

  /** @type {Match[]} */
  const matches = [];
  const seen = new Set();
  let failures = 0;

  for (const result of results) {
    if (result.status === "rejected") {
      failures += 1;
      continue;
    }
    for (const match of result.value.matches) {
      if (seen.has(match.id)) continue;
      seen.add(match.id);
      matches.push(match);
    }
  }

  if (!matches.length && failures === results.length) throw new Error("Fixtures did not load");

  return { matches: matches.sort((a, b) => a.startsAt - b.startsAt), failures };
}

/** ESPN expects `YYYYMMDD` in UTC. @param {number} [count] */
function nextDates(count = 3) {
  const out = [];
  const now = new Date();
  for (let index = 0; index < count; index += 1) {
    const date = new Date(now.getTime() + index * 86400000);
    const iso = date.toISOString().slice(0, 10).replace(/-/g, "");
    out.push(iso);
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/* ESPN tables                                                                */
/* -------------------------------------------------------------------------- */

/**
 * League table(s). Football answers a single group; the NBA answers two
 * conferences, so the return value is always a list.
 * @param {string} slug
 */
export async function fetchTable(slug) {
  const entry = competition(slug);
  if (!entry.espn) throw new Error("No table for this competition");

  const payload = await jsonFetch(`${ESPN_CORE}/${entry.espn.sport}/${entry.espn.league}/standings`, {
    timeout: 14000,
  });

  const result = readStandings(payload, entry.sport);
  if (!result.tables.length) throw new Error("Table unavailable");
  return result;
}

/**
 * Pure standings reader. Football nests one group under `children[0]`; the NBA
 * nests two conferences, each with its own `standings.entries`. Both must come
 * out as separate tables.
 * @param {any} payload
 * @param {string} sport
 */
export function readStandings(payload, sport = "football") {
  const isFootball = sport === "football";
  /** @type {Table[]} */
  const tables = [];

  // Football nests entries under `children[].standings.entries`; basketball puts
  // one `standings` block on each conference child.
  const groups = Array.isArray(payload?.children) && payload.children.length ? payload.children : [payload];

  for (const group of groups) {
    const entries = group?.standings?.entries ?? payload?.standings?.entries ?? [];
    if (!Array.isArray(entries) || !entries.length) continue;

    /** @type {TableRow[]} */
    const rows = entries.map((groupEntry) => {
      const stats = Object.fromEntries(
        (groupEntry.stats ?? []).map((/** @type {any} */ stat) => [stat.name, stat.displayValue]),
      );
      const team = groupEntry.team ?? {};
      return {
        rank: Number(stats.rank ?? 0) || 0,
        team: {
          id: String(team.id ?? ""),
          name: team.displayName || team.name || "",
          short: team.shortDisplayName || team.name || "",
          abbr: team.abbreviation || "",
          logo: httpsOrEmpty(team.logos?.[0]?.href || ""),
          score: "",
          winner: false,
          form: "",
          record: stats.overall ?? "",
          order: 0,
          color: "",
        },
        cells: isFootball
          ? pickCells(stats, ["gamesPlayed", "wins", "ties", "losses", "pointsFor", "pointsAgainst", "pointDifferential"])
          : pickCells(stats, ["overall", "winPercent", "gamesBehind", "avgPointsFor", "avgPointsAgainst", "streak"]),
        points: String(stats.points ?? ""),
        form: "",
        note: groupEntry.note?.description ?? "",
        noteColor: groupEntry.note?.color ?? "",
      };
    });

    tables.push({
      title: group?.name || payload?.name || entry.short,
      columns: isFootball
        ? ["GP", "W", "D", "L", "GF", "GA", "GD"]
        : ["W-L", "PCT", "GB", "PPG", "OPP", "STRK"],
      rows: rows.sort((a, b) => (a.rank || 99) - (b.rank || 99)),
    });
  }

  return {
    tables,
    season: payload?.children?.[0]?.standings?.seasonDisplayName ?? payload?.standings?.seasonDisplayName ?? "",
    note: isFootball ? "GD = goal difference" : "PCT = win percentage, GB = games behind",
  };
}

/**
 * @param {Record<string, string>} stats
 * @param {string[]} keys
 */
function pickCells(stats, keys) {
  return keys.map((key) => String(stats[key] ?? "—"));
}

/* -------------------------------------------------------------------------- */
/* ESPN match detail                                                          */
/* -------------------------------------------------------------------------- */

/**
 * Everything a match page needs: the scoreline, scorers and cards, team stats
 * and the published leaders.
 * @param {string} slug
 * @param {string} eventId
 */
export async function fetchMatch(slug, eventId) {
  const entry = competition(slug);
  if (!entry.espn) throw new Error("No match data for this competition");

  const payload = await jsonFetch(
    `${ESPN_BASE}/${entry.espn.sport}/${entry.espn.league}/summary?event=${encodeURIComponent(eventId)}`,
    { timeout: 16000 },
  );

  return { ...readSummary(payload), eventId };
}

/**
 * Pure reader for a summary payload, exported so the timeline and statistics
 * parsing can be tested against a real response without a network.
 * @param {any} payload
 */
export function readSummary(payload) {

  /** @type {Scorer[]} */
  const scorers = [];
  /** @type {Card[]} */
  const cards = [];
  /** @type {Map<string, string>} */
  const teamNames = new Map();
  for (const team of payload?.boxscore?.teams ?? []) {
    teamNames.set(String(team.team?.id ?? ""), team.team?.displayName ?? "");
  }

  // ESPN publishes the timeline as `keyEvents` (newer) or `commentary`.
  for (const key of ["keyEvents", "commentary"]) {
    const events = Array.isArray(payload?.[key]) ? payload[key] : [];
    for (const item of events) {
      const type = String(item?.type?.text ?? item?.type ?? "").toLowerCase();
      const text = String(item?.text ?? "");
      const minute = String(item?.clock?.displayValue ?? item?.time?.displayValue ?? "");
      const player = item?.participants?.[0]?.athlete?.displayName ?? item?.athlete?.displayName ?? "";
      const teamId = String(item?.team?.id ?? "");
      const team = teamNames.get(teamId) ?? item?.team?.displayName ?? "";

      const own = /own goal/.test(text);
      const penalty = /penalty/.test(text);
      if (/goal|scored|scores/.test(type + " " + text) && !/disallow|no goal/.test(text)) {
        if (player) scorers.push({ player, minute, team, own, penalty });
      } else if (/card/.test(type)) {
        const kind = /red/.test(type + text) ? "red" : "yellow";
        if (player) cards.push({ player, minute, team, kind });
      }
    }
  }

  // Team statistics, side by side. `boxscore.teams[].statistics` is labelled.
  /** @type {StatRow[]} */
  const stats = [];
  const [first, second] = payload?.boxscore?.teams ?? [];
  if (first && second) {
    const labelled = new Map(
      (first.statistics ?? []).map((/** @type {any} */ stat) => [stat.name, stat.displayValue ?? ""]),
    );
    for (const stat of second.statistics ?? []) {
      const label = stat.label || stat.name;
      const homeValue = labelled.get(stat.name);
      if (homeValue === undefined || homeValue === "" || stat.displayValue === "") continue;
      stats.push({ label, home: String(homeValue), away: String(stat.displayValue) });
    }
  }

  /** @type {Leader[]} */
  const leaders = [];
  for (const group of payload?.leaders ?? []) {
    const top = group?.leaders?.[0];
    if (!top) continue;
    leaders.push({
      title: group.displayName || group.name || "Leaders",
      player: top.athlete?.displayName ?? "",
      value: String(top.displayValue ?? ""),
      team: teamNames.get(String(top.team?.id ?? "")) ?? "",
    });
  }

  const form = (payload?.lastFiveGames ?? []).map((/** @type {any} */ side) => ({
      id: String(side.team?.id ?? ""),
      name: side.team?.displayName ?? "",
      logo: httpsOrEmpty(side.team?.logo ?? ""),
      games: (side.events ?? []).map((/** @type {any} */ game) => ({
        id: String(game.id ?? ""),
        date: Date.parse(game.gameDate ?? "") || 0,
        opponent: game.opponent?.displayName ?? "",
        opponentLogo: httpsOrEmpty(game.opponentLogo ?? ""),
        atVs: game.atVs === "@" ? "@" : "vs",
        score: game.score ?? "",
        result: game.gameResult ?? "",
      })),
    }));

  const venue = payload?.gameInfo?.venue?.fullName ?? "";
  const city = [payload?.gameInfo?.venue?.address?.city, payload?.gameInfo?.venue?.address?.country]
    .filter(Boolean)
    .join(", ");
  const attendance = payload?.gameInfo?.attendance ? String(payload.gameInfo.attendance) : "";

  return { venue, city, attendance, scorers, cards, stats, leaders, form };
}

/* -------------------------------------------------------------------------- */
/* ESPN news                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * Editorial coverage for a competition, shaped like every other story on the
 * site so it can sit in a StoryCard.
 * @param {string} slug
 * @param {number} [limit]
 */
export async function fetchSportNews(slug, limit = 8) {
  const entry = competition(slug);
  if (!entry.espn) throw new Error("No news for this competition");

  const payload = await jsonFetch(
    `${ESPN_BASE}/${entry.espn.sport}/${entry.espn.league}/news?limit=${limit}`,
    { timeout: 14000 },
  );

  const articles = Array.isArray(payload?.articles) ? payload.articles : [];
  return {
    articles: articles.map((/** @type {any} */ item) => {
      const header = (item.images ?? []).find((/** @type {any} */ img) => img.type === "header") ?? item.images?.[0];
      return {
        id: `sport:${item.id}`,
        title: String(item.headline ?? ""),
        url: String(item.links?.web?.href ?? ""),
        source: "Sport desk",
        domain: "espn.com",
        section: "sport",
        publishedAt: Date.parse(item.published ?? "") || Date.now(),
        image: httpsOrEmpty(header?.url ?? ""),
        summary: String(item.description ?? ""),
        author: String(item.byline ?? ""),
        kind: "press",
        tags: [entry.short],
        points: 0,
        comments: 0,
        country: "",
        language: "en",
        readingTime: 0,
        media: "article",
        videoUrl: "",
        duration: 0,
      };
    }),
    updatedAt: Date.parse(payload?.articles?.[0]?.lastModified ?? "") || Date.now(),
  };
}

/* -------------------------------------------------------------------------- */
/* OpenLigaDB — German football cross-check                                   */
/* -------------------------------------------------------------------------- */

/**
 * Current season label for OpenLigaDB (it keys seasons by start year).
 */
function olbSeason(now = new Date()) {
  const year = now.getUTCFullYear();
  // European seasons start in August; before that the previous year is current.
  return now.getUTCMonth() >= 7 ? year : year - 1;
}

/**
 * Fixtures and results from the second provider.
 * @param {string} [leagueId]
 */
export async function fetchOlbMatches(leagueId = "bl1") {
  const payload = await jsonFetch(`${OLB_BASE}/getmatchdata/${leagueId}/${olbSeason()}`, {
    timeout: 16000,
  });
  if (!Array.isArray(payload)) throw new Error("OpenLigaDB did not return matches");

  return {
    matches: payload.map((/** @type {any} */ item) => {
      const full = (item.matchResults ?? []).find((/** @type {any} */ r) => r.resultTypeID === 2);
      const half = (item.matchResults ?? []).find((/** @type {any} */ r) => r.resultTypeID === 1);
      const started = Boolean(full);
      return {
        id: `olb:${item.matchID}`,
        startsAt: Date.parse(item.matchDateTimeUTC ?? item.matchDateTime ?? "") || 0,
        league: item.leagueName ?? "",
        leagueSlug: "bundesliga",
        sport: "football",
        venue: item.location?.locationStadium ?? "",
        city: item.location?.locationCity ?? "",
        attendance: item.numberOfViewers ? String(item.numberOfViewers) : "",
        state: item.matchIsFinished ? "post" : started ? "in" : "pre",
        live: !item.matchIsFinished && started,
        completed: Boolean(item.matchIsFinished),
        statusName: item.matchIsFinished ? "STATUS_FULL_TIME" : started ? "STATUS_IN_PROGRESS" : "STATUS_SCHEDULED",
        status: item.matchIsFinished ? "FT" : started ? "Live" : "Scheduled",
        home: olbTeam(item.team1, full?.pointsTeam1, item.matchIsFinished),
        away: olbTeam(item.team2, full?.pointsTeam2, item.matchIsFinished),
        detail: item.group?.groupName ?? "",
        link: "",
        extra: {
          scorers: (item.goals ?? []).map((/** @type {any} */ goal) => ({
            player: goal.goalGetterName ?? "",
            minute: goal.matchMinute ? `${goal.matchMinute}'` : "",
            team: goal.scoringTeamId === item.team1?.teamId ? item.team1?.teamName : item.team2?.teamName,
            own: Boolean(goal.isOwnGoal),
            penalty: Boolean(goal.isPenalty),
          })),
          cards: [],
          stats: half
            ? [
                { label: "Half-time", home: String(half.pointsTeam1), away: String(half.pointsTeam2) },
                { label: "Full-time", home: String(full?.pointsTeam1 ?? 0), away: String(full?.pointsTeam2 ?? 0) },
              ]
            : [],
          leaders: [],
        },
      };
    }),
    source: "openligadb",
  };
}

/**
 * @param {any} team
 * @param {number|undefined} score
 * @param {boolean} finished
 */
function olbTeam(team, score, finished) {
  return {
    id: String(team?.teamId ?? ""),
    name: team?.teamName ?? "",
    short: team?.shortName ?? team?.teamName ?? "",
    abbr: team?.tla ?? "",
    logo: httpsOrEmpty(team?.teamIconUrl ?? ""),
    score: finished && score !== undefined ? String(score) : "",
    winner: false,
    form: "",
    record: "",
    order: 0,
    color: "",
  };
}

/**
 * OpenLigaDB league table, which the Bundesliga page uses as a second opinion.
 * @param {string} [leagueId]
 */
export async function fetchOlbTable(leagueId = "bl1") {
  const payload = await jsonFetch(`${OLB_BASE}/getbltable/${leagueId}/${olbSeason()}`, { timeout: 15000 });
  if (!Array.isArray(payload)) throw new Error("OpenLigaDB did not return a table");

  return {
    title: "Bundesliga",
    columns: ["Sp", "S", "U", "N", "Tore", "Diff", "Pkt"],
    rows: payload.map((/** @type {any} */ row, index) => ({
      rank: index + 1,
      team: {
        id: String(row.teamInfoId ?? ""),
        name: row.teamName ?? "",
        short: row.shortName ?? "",
        abbr: row.tla ?? "",
        logo: httpsOrEmpty(row.teamIconUrl ?? ""),
        score: "",
        winner: false,
        form: "",
        record: "",
        order: 0,
        color: "",
      },
      cells: [
        String(row.matches ?? ""),
        String(row.won ?? ""),
        String(row.draw ?? ""),
        String(row.lost ?? ""),
        `${row.goals ?? 0}:${row.opponentGoals ?? 0}`,
        String(row.goalDiff ?? ""),
        String(row.points ?? ""),
      ],
      points: String(row.points ?? ""),
      form: "",
      note: "",
      noteColor: "",
    })),
  };
}

/* -------------------------------------------------------------------------- */
/* Latency                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Measure a provider round trip the way the browser experiences it: request
 * start → response body read. Reported as a distribution, not a single number,
 * because one call says nothing about a network.
 * @param {string} url
 * @param {{ samples?: number }} [options]
 */
export async function measureLatency(url, { samples = 3 } = {}) {
  /** @type {number[]} */
  const timings = [];
  /** @type {string[]} */
  const errors = [];
  let bytes = 0;

  for (let index = 0; index < samples; index += 1) {
    const started = performance.now();
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      const response = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: "application/json" },
        mode: "cors",
        credentials: "omit",
        cache: "no-store",
      });
      clearTimeout(timer);
      // Keep status codes and transport failures distinguishable. They used to
      // collapse into the same string, so "503" could mean the server said 503
      // or that nothing answered at all.
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const body = await response.text();
      bytes += body.length;
      timings.push(performance.now() - started);
    } catch (error) {
      const aborted = error instanceof DOMException && error.name === "AbortError";
      errors.push(
        aborted
          ? "Timed out"
          : error instanceof Error
            ? error.message
            : "Did not complete",
      );
    }
  }

  return { url, timings, errors, bytes: Math.round(bytes / Math.max(1, timings.length)) };
}

/**
 * Summarise a set of timings: min / median / p95 / max, in milliseconds.
 * @param {number[]} values
 */
export function summarise(values = []) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const at = (/** @type {number} */ fraction) =>
    sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * fraction))];
  return {
    min: Math.round(sorted[0]),
    median: Math.round(at(0.5)),
    p95: Math.round(at(0.95)),
    max: Math.round(sorted[sorted.length - 1]),
    mean: Math.round(sorted.reduce((sum, value) => sum + value, 0) / sorted.length),
    count: sorted.length,
  };
}

/**
 * A rating for a median round trip, so the UI can say something honest instead
 * of just printing a number.
 * @param {number} ms
 */
export function latencyGrade(ms) {
  if (!ms) return { label: "no data", tone: "muted" };
  if (ms < 250) return { label: "excellent", tone: "good" };
  if (ms < 600) return { label: "good", tone: "good" };
  if (ms < 1200) return { label: "acceptable", tone: "warn" };
  return { label: "slow", tone: "bad" };
}

/** URLs the latency panel probes, one per provider. */
export const LATENCY_TARGETS = [
  { label: "Scores & fixtures", url: `${ESPN_BASE}/soccer/eng.1/scoreboard` },
  { label: "League tables", url: `${ESPN_CORE}/soccer/eng.1/standings` },
  { label: "Match detail", url: `${ESPN_BASE}/soccer/eng.1/summary?event=401879212` },
  { label: "Sport news", url: `${ESPN_BASE}/soccer/eng.1/news?limit=3` },
  { label: "Fixtures (2nd provider)", url: `${OLB_BASE}/getmatchdata/bl1/${olbSeason()}` },
  { label: "Table (2nd provider)", url: `${OLB_BASE}/getbltable/bl1/${olbSeason()}` },
];
