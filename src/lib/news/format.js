/** Shared formatting + text helpers. */

/**
 * Format a timestamp as a compact relative string ("12m", "3h", "2d").
 * @param {number | string | Date} value
 * @param {number} [now]
 */
export function timeAgo(value, now = Date.now()) {
  const ts = toTimestamp(value);
  if (!ts) return "";
  const diff = Math.max(0, now - ts);
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d`;
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(ts));
}

/** @param {number | string | Date} value */
export function toTimestamp(value) {
  if (!value) return 0;
  if (typeof value === "number") return value;
  if (value instanceof Date) return value.getTime();
  const parsed = Date.parse(value);
  // Feeds do publish broken dates; the story is still current, so keep it
  // rather than letting it sort to 1970 and vanish from every desk.
  return Number.isNaN(parsed) ? Date.now() : parsed;
}

/** @param {number | string | Date} value */
export function formatDateTime(value) {
  const ts = toTimestamp(value);
  if (!ts) return "";
  return new Intl.DateTimeFormat("en", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(ts));
}

/**
 * @param {number | string | Date} value
 * @param {Intl.DateTimeFormatOptions} [options]
 */
export function formatDate(value, options = { day: "numeric", month: "long", year: "numeric" }) {
  const ts = toTimestamp(value);
  if (!ts) return "";
  return new Intl.DateTimeFormat("en", options).format(new Date(ts));
}

/** Strip markup that comes through RSS/HTML summaries. */
export function stripHtml(input = "") {
  if (!input) return "";
  let text = String(input);
  // Drop script/style blocks entirely.
  text = text.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ");
  text = text.replace(/<[^>]+>/g, " ");
  text = decodeEntities(text);
  text = text.replace(/\s+/g, " ").trim();
  text = text.replace(/\s*(Continue reading\.{0,3}|Read more\.{0,3})\s*$/i, "");
  return text;
}

/** @param {string} text */
export function decodeEntities(text = "") {
  const named = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: " ",
    rsquo: "’",
    lsquo: "‘",
    ldquo: "“",
    rdquo: "”",
    ndash: "–",
    mdash: "—",
    hellip: "…",
  };
  return String(text)
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => safeFromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => safeFromCodePoint(parseInt(dec, 10)))
    .replace(
      /&([a-z]+);/gi,
      (/** @type {string} */ match, /** @type {string} */ name) =>
        named[/** @type {keyof named} */ (name.toLowerCase())] ?? match,
    );
}

/**
 * @param {number} code
 */
function safeFromCodePoint(code) {
  try {
    return String.fromCodePoint(code);
  } catch {
    return "";
  }
}

/** Trim text to a whole-word summary. */
export function truncate(input = "", length = 180) {
  const text = String(input).trim();
  if (text.length <= length) return text;
  const cut = text.slice(0, length);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > 60 ? lastSpace : length).trim()}…`;
}

/** Human label for a publisher domain, e.g. "www.ft.com" -> "FT". */
export function domainLabel(domain = "") {
  const clean = String(domain).replace(/^www\./, "");
  const known = {
    "bbc.co.uk": "BBC",
    "bbc.com": "BBC",
    "cnn.com": "CNN",
    "nytimes.com": "The New York Times",
    "theguardian.com": "The Guardian",
    "reuters.com": "Reuters",
    "apnews.com": "AP",
    "aljazeera.com": "Al Jazeera",
    "france24.com": "France 24",
    "dw.com": "DW",
    "ft.com": "Financial Times",
    "bloomberg.com": "Bloomberg",
    "wsj.com": "WSJ",
    "thehindu.com": "The Hindu",
    "scmp.com": "SCMP",
    "japantimes.co.jp": "The Japan Times",
    "africanews.com": "Africanews",
    "nation.africa": "Nation",
    "newtimes.co.rw": "The New Times",
    "theeastafrican.co.ke": "The EastAfrican",
    "monitor.co.ug": "Daily Monitor",
    "standardmedia.co.ke": "The Standard",
  };
  if (known[/** @type {keyof known} */ (clean)]) return known[/** @type {keyof known} */ (clean)];
  return clean
    .replace(/\.(com|org|net|co\.uk|co\.ke|co\.rw|co\.jp|news|africa|cn|in|ru|de|fr|it|es|com\.au)$/i, "")
    .split(".")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

/** Deterministic small hash, used for stable placeholder gradients. */
export function hashCode(input = "") {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

/** First letter(s) for avatar fallbacks. */
export function initials(name = "") {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

/** Article id derived from its canonical URL (safe for URL search params). */
export function articleIdFromUrl(url = "") {
  return encodeURIComponent(url);
}
