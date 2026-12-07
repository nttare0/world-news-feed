/**
 * Fixture grouping.
 *
 * Kept free of reactivity and network code so the rules can be tested directly
 * and the store stays a thin wrapper.
 */

/**
 * Split a fixture list into the three lists the page shows.
 *
 * A six-hour grace window keeps a match in "upcoming" right through its
 * scheduled kick-off. A postponed or abandoned match arrives with
 * `state: "post"` but is never `completed`; it must still be listed, so anything
 * unfinished is treated as upcoming even if its date has passed.
 *
 * @param {import("./api.js").Match[]} matches
 * @param {number} [now]
 */
export function groupMatches(matches = [], now = Date.now()) {
  const grace = 6 * 3600_000;
  return {
    live: matches.filter((match) => match.live),
    upcoming: matches
      .filter((match) => !match.live && !match.completed && match.startsAt >= now - grace)
      .sort((a, b) => a.startsAt - b.startsAt),
    results: matches
      .filter((match) => match.state === "post" && match.completed)
      .sort((a, b) => b.startsAt - a.startsAt),
  };
}
