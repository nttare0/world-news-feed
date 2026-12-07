/** Sport-specific formatting helpers. */

/**
 * Kick-off time in the reader's own timezone — the fixture is only useful if it
 * says when to watch it where you are.
 * @param {number} ts
 */
export function formatTime(ts) {
  if (!ts) return "";
  return new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" }).format(new Date(ts));
}

/** "Today" / "Tomorrow" / "Sat 12 Dec". @param {number} ts */
export function formatDay(ts, now = Date.now()) {
  if (!ts) return "";
  const startOf = (/** @type {number} */ value) => {
    const date = new Date(value);
    date.setHours(0, 0, 0, 0);
    return date.getTime();
  };
  const days = Math.round((startOf(ts) - startOf(now)) / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  return new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short" }).format(
    new Date(ts),
  );
}

/** Group fixtures under day headings. @param {{ startsAt: number }[]} matches */
export function groupByDay(matches = []) {
  /** @type {{ key: string, label: string, matches: any[] }[]} */
  const groups = [];
  for (const match of matches) {
    const date = new Date(match.startsAt);
    const key = date.toISOString().slice(0, 10);
    let group = groups.find((item) => item.key === key);
    if (!group) {
      group = { key, label: formatDay(match.startsAt), matches: [] };
      groups.push(group);
    }
    group.matches.push(match);
  }
  return groups;
}

/** Millisecond duration as "820 ms" or "1.4 s". @param {number} ms */
export function formatMs(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return "—";
  return ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`;
}

/** Byte count as "12 KB". @param {number} bytes */
export function formatBytes(bytes) {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
