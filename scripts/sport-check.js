/**
 * Sport data regression tests — no network.
 *
 * The normalisers are the risky part: provider payloads are huge, deeply nested
 * and inconsistent between sports (football has draws and goals, basketball has
 * conferences and win percentages; some cricket events have no score at all).
 * These fixtures are trimmed copies of real responses, and each one must come
 * out as a usable Match/Team without throwing.
 *
 * Run with: npm run test:sport
 */

import { COMPETITIONS, readEvent, readTeam, readStandings, readSummary, latencyGrade, summarise } from "../src/lib/sport/api.js";
import { formatDay, formatMs, groupByDay } from "../src/lib/sport/format.js";
import { groupMatches } from "../src/lib/sport/group.js";

let passed = 0;
/** @type {string[]} */
const failures = [];

/**
 * @param {string} name
 * @param {() => void} fn
 */
function test(name, fn) {
  try {
    fn();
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

/* -------------------------------------------------------------------------- */
/* Real payload shapes, trimmed                                               */
/* -------------------------------------------------------------------------- */

/** A finished Premier League match (Everton 2–2 Fulham). */
const FINISHED = {
  id: "401879212",
  date: "2026-12-06T14:00Z",
  competitions: [
    {
      id: "401879212",
      date: "2026-12-06T14:00Z",
      attendance: 51226,
      status: {
        clock: 5400,
        displayClock: "90'+4'",
        period: 2,
        type: {
          id: "28",
          name: "STATUS_FULL_TIME",
          state: "post",
          completed: true,
          description: "Full Time",
          detail: "FT",
          shortDetail: "FT",
        },
      },
      venue: { id: "10318", fullName: "Hill Dickinson Stadium", address: { city: "Liverpool", country: "England" } },
      broadcasts: [{ market: "national", names: ["Peacock"] }],
      competitors: [
        {
          id: "368",
          order: 0,
          homeAway: "home",
          winner: false,
          form: "DLDLW",
          score: "2",
          records: [{ name: "All Splits", type: "total", summary: "4-6-4" }],
          team: {
            id: "368",
            abbreviation: "EVE",
            displayName: "Everton",
            shortDisplayName: "Everton",
            name: "Everton",
            color: "0606fa",
            logo: "https://a.espncdn.com/i/teamlogos/soccer/500/368.png",
          },
        },
        {
          id: "370",
          order: 1,
          homeAway: "away",
          winner: false,
          form: "DDLDD",
          score: "2",
          records: [{ name: "All Splits", type: "total", summary: "2-7-5" }],
          team: {
            id: "370",
            abbreviation: "FUL",
            displayName: "Fulham",
            shortDisplayName: "Fulham",
            name: "Fulham",
            color: "ffffff",
            logo: "https://a.espncdn.com/i/teamlogos/soccer/500/370.png",
          },
        },
      ],
    },
  ],
};

/** An upcoming fixture — no score yet, status "pre". */
const SCHEDULED = {
  id: "401879206",
  date: "2026-12-12T15:00Z",
  competitions: [
    {
      id: "401879206",
      date: "2026-12-12T15:00Z",
      attendance: 0,
      status: {
        clock: 0,
        displayClock: "0'",
        type: {
          id: "1",
          name: "STATUS_SCHEDULED",
          state: "pre",
          completed: false,
          description: "Scheduled",
          shortDetail: "Scheduled",
        },
      },
      venue: { id: "279", fullName: "Craven Cottage", address: { city: "London", country: "England" } },
      competitors: [
        { id: "370", homeAway: "home", score: "0", team: { id: "370", displayName: "Fulham", logo: "https://x/370.png" } },
        { id: "337", homeAway: "away", score: "0", team: { id: "337", displayName: "Brentford", logo: "https://x/337.png" } },
      ],
    },
  ],
};

/** A live match with a running clock. */
const LIVE = {
  id: "999",
  date: "2026-12-07T20:00Z",
  competitions: [
    {
      status: {
        displayClock: "67'",
        type: { name: "STATUS_IN_PROGRESS", state: "in", completed: false, shortDetail: "67'" },
      },
      competitors: [
        { homeAway: "home", score: "1", winner: false, team: { id: "1", displayName: "Home", logo: "" } },
        { homeAway: "away", score: "0", winner: false, team: { id: "2", displayName: "Away", logo: "" } },
      ],
    },
  ],
};

/** A postponed match: state "post" but never completed. */
const POSTPONED = {
  id: "401901998",
  date: "2026-12-08T17:30Z",
  competitions: [
    {
      status: {
        displayClock: "0'",
        type: {
          name: "STATUS_POSTPONED",
          state: "post",
          completed: false,
          description: "Postponed",
          shortDetail: "Postponed",
        },
      },
      competitors: [
        { homeAway: "home", score: "0", team: { id: "7085", displayName: "Orlando Pirates", logo: "https://x/o.png" } },
        { homeAway: "away", score: "0", team: { id: "18615", displayName: "Stellenbosch", logo: "https://x/s.png" } },
      ],
    },
  ],
};

/** A cricket event with TBA teams and no score at all. */
const CRICKET = {
  id: "1556786",
  date: "2027-10-02T08:00Z",
  competitions: [
    {
      status: { type: { name: "STATUS_SCHEDULED", state: "pre", completed: false, shortDetail: "Scheduled" } },
      competitors: [
        { homeAway: "home", winner: "false", score: "", team: { id: "984779", displayName: "TBA", logos: [null] } },
        { homeAway: "away", winner: "false", score: "", team: { id: "984778", displayName: "TBC", logos: [] } },
      ],
    },
  ],
};

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

console.log("Match normalisation");

test("a finished match keeps its score, venue and attendance", () => {
  const match = readEvent(FINISHED, { league: "English Premier League", leagueSlug: "premier-league", sport: "soccer" });
  eq(match.home.name, "Everton", "home");
  eq(match.away.name, "Fulham", "away");
  eq(match.home.score, "2", "home score");
  eq(match.away.score, "2", "away score");
  eq(match.completed, true, "completed");
  eq(match.live, false, "not live");
  eq(match.status, "FT", "status label");
  eq(match.venue, "Hill Dickinson Stadium", "venue");
  eq(match.city, "Liverpool, England", "city");
  eq(match.attendance, "51226", "attendance");
  eq(match.home.form, "DLDLW", "form");
  eq(match.home.record, "4-6-4", "record");
  ok(match.startsAt > 0, "kick-off parsed");
  ok(/a\.espncdn\.com/.test(match.home.logo), "logo kept");
  eq(match.home.color, "#0606fa", "colour gets a hash");
  eq(match.detail, "Peacock", "broadcast");
});

test("a scheduled fixture has no score to show", () => {
  const match = readEvent(SCHEDULED, { sport: "soccer" });
  eq(match.state, "pre", "state");
  eq(match.completed, false, "not completed");
  eq(match.status, "Scheduled", "label");
  ok(match.startsAt > Date.parse("2026-12-11"), "kick-off in the future");
});

test("a live match reports its clock and is flagged live", () => {
  const match = readEvent(LIVE, { sport: "soccer" });
  eq(match.state, "in", "state");
  eq(match.live, true, "live");
  eq(match.status, "67'", "clock shown as the status");
});

test("a postponed match is not treated as a result", () => {
  const match = readEvent(POSTPONED, { sport: "soccer" });
  eq(match.completed, false, "completed stays false");
  eq(match.status, "Postponed", "label");
  eq(match.home.score, "0", "placeholder score");
});

test("a cricket event with TBA teams and no scores does not throw", () => {
  const match = readEvent(CRICKET, { sport: "cricket" });
  eq(match.home.name, "TBA", "home");
  eq(match.away.name, "TBC", "away");
  eq(match.home.score, "", "no invented score");
  eq(match.home.logo, "", "null logo dropped");
});

test("an empty event degrades instead of throwing", () => {
  const match = readEvent({}, {});
  eq(match.home.name, "Unknown", "placeholder name");
  eq(match.state, "pre", "defaults to upcoming");
  eq(match.startsAt, 0, "no date");
});

test("team reader tolerates a bare team object", () => {
  const team = readTeam({ team: { id: 5, name: "Solo" } });
  eq(team.name, "Solo", "name");
  eq(team.id, "5", "id is a string");
  eq(team.logo, "", "no logo");
});

console.log("Catalogue");

test("every competition is completable from the catalogue", () => {
  eq(COMPETITIONS.length > 5, true, "enough competitions");
  for (const entry of COMPETITIONS) {
    ok(entry.slug && entry.name && entry.short, `${entry.slug} is complete`);
    ok(entry.espn?.sport && entry.espn?.league, `${entry.slug} has an ESPN path`);
    ok(["football", "basketball", "cricket"].includes(entry.sport), `${entry.slug} has a sport`);
  }
  const slugs = COMPETITIONS.map((item) => item.slug);
  eq(new Set(slugs).size, slugs.length, "slugs are unique");
});

test("only competitions with a second provider claim one", () => {
  for (const entry of COMPETITIONS) {
    if (entry.olbId) ok(entry.sport === "football", `${entry.slug} cross-check is football`);
  }
});

console.log("Latency summary");

test("summarise reports min/median/p95/max", () => {
  const stats = summarise([100, 120, 300, 900, 1000]);
  eq(stats.min, 100, "min");
  eq(stats.median, 300, "median");
  eq(stats.max, 1000, "max");
  eq(stats.count, 5, "count");
  eq(summarise([]), null, "empty set has no summary");
});

test("latency grades follow the documented thresholds", () => {
  eq(latencyGrade(120).label, "excellent", "120ms");
  eq(latencyGrade(400).label, "good", "400ms");
  eq(latencyGrade(900).label, "acceptable", "900ms");
  eq(latencyGrade(2500).label, "slow", "2.5s");
  eq(latencyGrade(0).label, "no data", "no samples");
});

test("milliseconds format readably", () => {
  eq(formatMs(820), "820 ms", "under a second");
  eq(formatMs(1400), "1.4 s", "over a second");
  eq(formatMs(0), "—", "missing");
});

console.log("Dates");

test("relative days are named, not dated", () => {
  const now = Date.parse("2026-12-07T12:00:00Z");
  eq(formatDay(Date.parse("2026-12-07T20:00:00Z"), now), "Today", "today");
  eq(formatDay(Date.parse("2026-12-08T20:00:00Z"), now), "Tomorrow", "tomorrow");
  eq(formatDay(Date.parse("2026-12-06T20:00:00Z"), now), "Yesterday", "yesterday");
  ok(/\d/.test(formatDay(Date.parse("2026-12-19T20:00:00Z"), now)), "further out keeps a date");
});

test("fixtures group by calendar day, in order", () => {
  const matches = [
    { startsAt: Date.parse("2026-12-12T15:00:00Z") },
    { startsAt: Date.parse("2026-12-12T17:30:00Z") },
    { startsAt: Date.parse("2026-12-13T14:00:00Z") },
  ];
  const groups = groupByDay(matches);
  eq(groups.length, 2, "two days");
  eq(groups[0].matches.length, 2, "first day has both");
  eq(groups[1].matches.length, 1, "second day has one");
});

/* -------------------------------------------------------------------------- */
/* Standings                                                                  */
/* -------------------------------------------------------------------------- */

/** Football: one group under children, with qualification notes. */
const FOOTBALL_TABLE = {
  name: "English Premier League",
  children: [
    {
      name: "2026-27 English Premier League",
      standings: {
        seasonDisplayName: "2026-27 English Premier League",
        entries: [
          {
            team: { id: "359", displayName: "Arsenal", shortDisplayName: "Arsenal", abbreviation: "ARS", logos: [{ href: "https://a/359.png" }] },
            note: { color: "#81D6AC", description: "Champions League", rank: 1 },
            stats: [
              { name: "gamesPlayed", displayValue: "14" },
              { name: "wins", displayValue: "9" },
              { name: "ties", displayValue: "4" },
              { name: "losses", displayValue: "1" },
              { name: "pointsFor", displayValue: "21" },
              { name: "pointsAgainst", displayValue: "11" },
              { name: "pointDifferential", displayValue: "+10" },
              { name: "points", displayValue: "31" },
              { name: "rank", displayValue: "1" },
            ],
          },
          {
            team: { id: "382", displayName: "Manchester City", shortDisplayName: "Man City", abbreviation: "MNC", logos: [{ href: "https://a/382.png" }] },
            stats: [
              { name: "gamesPlayed", displayValue: "14" },
              { name: "wins", displayValue: "8" },
              { name: "ties", displayValue: "3" },
              { name: "losses", displayValue: "3" },
              { name: "pointsFor", displayValue: "27" },
              { name: "pointsAgainst", displayValue: "17" },
              { name: "pointDifferential", displayValue: "+10" },
              { name: "points", displayValue: "27" },
              { name: "rank", displayValue: "2" },
            ],
          },
        ],
      },
    },
  ],
};

/** Basketball: two conference children, ordered by conference not by record. */
const NBA_TABLE = {
  name: "National Basketball Association",
  children: [
    {
      name: "Eastern Conference",
      standings: {
        entries: [
          {
            team: { id: "15", displayName: "Milwaukee Bucks", shortDisplayName: "Bucks", abbreviation: "MIL", logos: [{ href: "https://a/mil.png" }] },
            stats: [
              { name: "overall", displayValue: "5-19" },
              { name: "winPercent", displayValue: ".208" },
              { name: "gamesBehind", displayValue: "13" },
              { name: "avgPointsFor", displayValue: "110.2" },
              { name: "avgPointsAgainst", displayValue: "119.7" },
              { name: "streak", displayValue: "L1" },
            ],
          },
        ],
      },
    },
    {
      name: "Western Conference",
      standings: {
        entries: [
          {
            team: { id: "25", displayName: "Denver Nuggets", shortDisplayName: "Nuggets", abbreviation: "DEN", logos: [{ href: "https://a/den.png" }] },
            stats: [
              { name: "overall", displayValue: "18-6" },
              { name: "winPercent", displayValue: ".750" },
              { name: "gamesBehind", displayValue: "-" },
              { name: "avgPointsFor", displayValue: "118.4" },
              { name: "avgPointsAgainst", displayValue: "110.1" },
              { name: "streak", displayValue: "W5" },
            ],
          },
        ],
      },
    },
  ],
};

console.log("Standings");

test("a football table keeps rank, points and qualification notes", () => {
  const table = readStandings(FOOTBALL_TABLE, "football");
  eq(table.tables.length, 1, "one table");
  const [group] = table.tables;
  eq(group.columns, ["GP", "W", "D", "L", "GF", "GA", "GD"], "columns");
  eq(group.rows.length, 2, "two rows");
  eq(group.rows[0].team.name, "Arsenal", "leader");
  eq(group.rows[0].rank, 1, "rank");
  eq(group.rows[0].points, "31", "points");
  eq(group.rows[0].cells, ["14", "9", "4", "1", "21", "11", "+10"], "cells");
  eq(group.rows[0].note, "Champions League", "qualification note");
  eq(group.rows[0].noteColor, "#81D6AC", "zone colour");
  eq(group.rows[1].note, "", "no note where none is published");
});

test("each basketball conference becomes its own table", () => {
  const table = readStandings(NBA_TABLE, "basketball");
  eq(table.tables.length, 2, "two conferences");
  eq(table.tables.map((group) => group.title), ["Eastern Conference", "Western Conference"], "titles");
  eq(table.tables[0].columns.includes("PCT"), true, "win percentage column");
  eq(table.tables[0].rows[0].team.name, "Milwaukee Bucks", "east leader");
  eq(table.tables[1].rows[0].team.name, "Denver Nuggets", "west leader");
  eq(table.tables[0].rows[0].cells[0], "5-19", "overall record leads");
});

test("rows are ordered by rank even if the payload is not", () => {
  const shuffled = structuredClone(FOOTBALL_TABLE);
  shuffled.children[0].standings.entries.reverse();
  const table = readStandings(shuffled, "football");
  eq(table.tables[0].rows.map((row) => row.rank), [1, 2], "sorted by rank");
});

test("an empty standings payload yields no tables instead of throwing", () => {
  eq(readStandings({}, "football").tables.length, 0, "no children");
  eq(readStandings({ children: [{ standings: { entries: [] } }] }, "football").tables.length, 0, "no entries");
});

/* -------------------------------------------------------------------------- */
/* Match summary                                                              */
/* -------------------------------------------------------------------------- */

/** Trimmed from the real Everton 2–2 Fulham summary payload. */
const SUMMARY = {
  boxscore: {
    teams: [
      {
        team: { id: "368", displayName: "Everton", logo: "https://x/368.png" },
        statistics: [
          { name: "possessionPct", displayValue: "48.8", label: "Possession" },
          { name: "totalShots", displayValue: "20", label: "SHOTS" },
          { name: "yellowCards", displayValue: "1", label: "Yellow Cards" },
          { name: "saves", displayValue: "", label: "Saves" },
        ],
        homeAway: "home",
      },
      {
        team: { id: "370", displayName: "Fulham", logo: "https://x/370.png" },
        statistics: [
          { name: "possessionPct", displayValue: "51.2", label: "Possession" },
          { name: "totalShots", displayValue: "15", label: "SHOTS" },
          { name: "yellowCards", displayValue: "2", label: "Yellow Cards" },
          { name: "saves", displayValue: "4", label: "Saves" },
        ],
        homeAway: "away",
      },
    ],
  },
  gameInfo: { venue: { fullName: "Hill Dickinson Stadium", address: { city: "Liverpool", country: "England" } }, attendance: 51226 },
  lastFiveGames: [
    {
      team: { id: "368", displayName: "Everton", logo: "https://x/368.png" },
      events: [
        { id: "1", gameDate: "2026-11-02T20:00Z", atVs: "@", score: "1-0", gameResult: "W", opponent: { displayName: "Newcastle United" }, opponentLogo: "https://x/361.png" },
        { id: "2", gameDate: "2026-11-06T20:00Z", atVs: "vs", score: "3-1", gameResult: "W", opponent: { displayName: "Coventry City" } },
      ],
    },
  ],
  keyEvents: [
    {
      type: { text: "Goal" },
      clock: { displayValue: "21'" },
      text: "Goal! Everton 1, Fulham 0. Dominic Calvert-Lewin",
      participants: [{ athlete: { displayName: "Dominic Calvert-Lewin" } }],
      team: { id: "368" },
    },
    {
      type: { text: "Goal" },
      clock: { displayValue: "45'+2'" },
      text: "Goal! Everton 1, Fulham 1. Rodrigo Muniz (penalty)",
      participants: [{ athlete: { displayName: "Rodrigo Muniz" } }],
      team: { id: "370" },
    },
    {
      type: { text: "Yellow Card" },
      clock: { displayValue: "63'" },
      text: "Yellow card, Joao Palhinha",
      participants: [{ athlete: { displayName: "Joao Palhinha" } }],
      team: { id: "370" },
    },
    {
      type: { text: "Goal" },
      clock: { displayValue: "90'+5'" },
      text: "Goal disallowed — offside",
      participants: [{ athlete: { displayName: "Someone" } }],
      team: { id: "368" },
    },
  ],
  leaders: [
    { displayName: "Goals", leaders: [{ displayValue: "4", athlete: { displayName: "Rodrigo Muniz" }, team: { id: "370" } }] },
  ],
};

console.log("Match summary");

test("team statistics pair up home and away", () => {
  const detail = readSummary(SUMMARY);
  const possession = detail.stats.find((row) => row.label === "Possession");
  eq(possession.home, "48.8", "home possession");
  eq(possession.away, "51.2", "away possession");
  eq(detail.stats.length, 3, "a statistic with one empty side is dropped");
  eq(detail.stats.some((row) => row.label === "Saves"), false, "blank pair skipped");
});

test("goals are read from the timeline, and disallowed ones are not", () => {
  const detail = readSummary(SUMMARY);
  eq(detail.scorers.length, 2, "two real goals");
  eq(detail.scorers[0].player, "Dominic Calvert-Lewin", "first scorer");
  eq(detail.scorers[0].minute, "21'", "minute");
  eq(detail.scorers[0].team, "Everton", "team name resolved from the boxscore");
  eq(detail.scorers[1].penalty, true, "penalty flagged");
  eq(detail.scorers.some((goal) => goal.player === "Someone"), false, "disallowed goal excluded");
});

test("cards are separated from goals", () => {
  const detail = readSummary(SUMMARY);
  eq(detail.cards.length, 1, "one card");
  eq(detail.cards[0].player, "Joao Palhinha", "carded player");
  eq(detail.cards[0].kind, "yellow", "yellow");
});

test("venue, attendance and leaders come through", () => {
  const detail = readSummary(SUMMARY);
  eq(detail.venue, "Hill Dickinson Stadium", "venue");
  eq(detail.city, "Liverpool, England", "city");
  eq(detail.attendance, "51226", "attendance");
  eq(detail.leaders[0].player, "Rodrigo Muniz", "top scorer");
  eq(detail.leaders[0].team, "Fulham", "leader team");
});

test("recent form keeps the result letters", () => {
  const detail = readSummary(SUMMARY);
  eq(detail.form[0].games.length, 2, "two games");
  eq(detail.form[0].games.map((game) => game.result), ["W", "W"], "results");
  eq(detail.form[0].games[0].atVs, "@", "away marker");
});

test("a summary with nothing in it does not throw", () => {
  const detail = readSummary({});
  eq(detail.scorers, [], "no scorers");
  eq(detail.stats, [], "no stats");
  eq(detail.form, [], "no form");
  eq(detail.venue, "", "no venue");
});

/* -------------------------------------------------------------------------- */
/* Grouping                                                                   */
/* -------------------------------------------------------------------------- */

console.log("Fixture grouping");

test("live, upcoming and finished matches land in the right list", () => {
  const now = Date.parse("2026-12-07T18:00:00Z");
  const grouped = groupMatches(
    [
      readEvent(LIVE, { sport: "soccer" }),
      readEvent(SCHEDULED, { sport: "soccer" }),
      readEvent(FINISHED, { sport: "soccer" }),
      readEvent(POSTPONED, { sport: "soccer" }),
    ],
    now,
  );
  eq(grouped.live.length, 1, "one live");
  eq(grouped.live[0].home.name, "Home", "the live one");
  // Two upcoming: the scheduled fixture and the postponed one, which must not
  // disappear just because its state is "post".
  eq(grouped.upcoming.length, 2, "two still to be played");
  // Sorted by kick-off: the postponed game is tomorrow, the fixture is the 12th.
  eq(grouped.upcoming.map((m) => m.home.name), ["Orlando Pirates", "Fulham"], "soonest first");
  eq(grouped.upcoming.some((m) => m.home.name === "Orlando Pirates"), true, "postponed kept");
  eq(grouped.results.length, 1, "one result");
  eq(grouped.results[0].home.name, "Everton", "the finished one");
});

test("a postponed match is filed as upcoming, not as a result", () => {
  const now = Date.parse("2026-12-07T18:00:00Z");
  const grouped = groupMatches([readEvent(POSTPONED, { sport: "soccer" })], now);
  eq(grouped.results.length, 0, "not a result");
  eq(grouped.upcoming.length, 1, "still to be played");
});

test("kick-off times sort ascending, results newest first", () => {
  const now = Date.parse("2026-12-07T18:00:00Z");
  const soon = { ...readEvent(SCHEDULED, {}), startsAt: Date.parse("2026-12-08T10:00:00Z") };
  const later = { ...readEvent(SCHEDULED, {}), startsAt: Date.parse("2026-12-09T10:00:00Z") };
  const upcoming = groupMatches([later, soon], now).upcoming;
  eq(upcoming.map((m) => m.startsAt), [soon.startsAt, later.startsAt], "nearest first");

  const old = { ...readEvent(FINISHED, {}), startsAt: Date.parse("2026-12-01T10:00:00Z") };
  const recent = { ...readEvent(FINISHED, {}), startsAt: Date.parse("2026-12-06T10:00:00Z") };
  const results = groupMatches([old, recent], now).results;
  eq(results.map((m) => m.startsAt), [recent.startsAt, old.startsAt], "newest result first");
});

test("a fixture that kicked off hours ago still shows as upcoming", () => {
  const now = Date.parse("2026-12-07T18:00:00Z");
  const delayed = { ...readEvent(SCHEDULED, {}), startsAt: now - 3600_000 };
  eq(groupMatches([delayed], now).upcoming.length, 1, "within the grace window");
});

/* -------------------------------------------------------------------------- */

console.log("");
if (failures.length) {
  console.error(`${failures.length} failed:`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}
console.log(`All ${passed} sport checks passed.`);
