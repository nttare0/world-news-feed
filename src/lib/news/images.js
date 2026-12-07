/**
 * Story imagery from Wikimedia Commons.
 *
 * Most news feeds ship no usable image (or a 140px thumbnail). Commons is a
 * free, key-less, CORS-enabled media API, and its `extmetadata` block gives us
 * the photographer and licence, which we surface as a credit under the photo.
 */

import { jsonFetch } from "./api.js";

const COMMONS = "https://commons.wikimedia.org/w/api.php";
const CACHE_PREFIX = "ubuntu-news:img:";
const TTL = 24 * 60 * 60 * 1000;

/** @type {Map<string, { at: number, value: CommonsImage[] }>} */
const memory = new Map();

/** Titles that are technically images but wrong for a news story. */
const REJECT = new RegExp(
  [
    "map", "diagram", "chart", "graph", "logo", "flag", "coat[ _]of[ _]arms", "seal",
    "poster", "screenshot", "infographic", "banknote", "stamp", "icon", "sprite",
    "signature", "banner", "montage", "collage", "timeline", "comparison", "table",
  ].join("|"),
  "i",
);

const STOPWORDS = new Set(
  ("the a an and or of in on at to for from with by as is are was were be been it its this that these those " +
    "after before over under new says say said will would could can may amid into than then there their they " +
    "he she his her we you our your not no but if while about against between during without more most also " +
    "up out just now today week year years day days first last two three one")
    .split(" "),
);

/** Topical fallback queries, used when a headline yields nothing. */
const SECTION_QUERIES = {
  world: "world news press conference",
  politics: "parliament building session",
  business: "stock exchange trading floor",
  technology: "data centre servers",
  science: "space launch rocket",
  sport: "football stadium crowd",
  culture: "art gallery exhibition",
  environment: "wind turbines landscape",
  search: "city skyline aerial",
};

/** @typedef {{ src: string, width: number, height: number, title: string, artist: string, license: string, page: string }} CommonsImage */

/**
 * Turn a headline into a short search phrase (4 meaningful words).
 * @param {string} title
 */
export function titleQuery(title = "") {
  const words = String(title)
    .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOPWORDS.has(word.toLowerCase()))
    .slice(0, 4);
  return words.join(" ");
}

/** @param {string} section */
export function sectionQuery(section = "world") {
  return SECTION_QUERIES[/** @type {keyof SECTION_QUERIES} */ (section)] ?? SECTION_QUERIES.world;
}

/**
 * Commons search often returns bursts of near-identical frames from the same
 * photographer. Keep one per title-stem and at most two per artist.
 */
function diverse() {
  const seenStems = new Set();
  const perArtist = new Map();
  return (/** @type {CommonsImage} */ image) => {
    const stem = image.title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 3)
      .join(" ");
    if (seenStems.has(stem)) return false;
    seenStems.add(stem);

    const artist = (image.artist || "unknown").toLowerCase();
    const count = perArtist.get(artist) ?? 0;
    if (count >= 2) return false;
    perArtist.set(artist, count + 1);
    return true;
  };
}

/** Strip the small amount of HTML Commons returns inside metadata values. */
function cleanText(value = "") {
  return String(value)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Search Commons for landscape photographs.
 * @param {string} query
 * @param {{ limit?: number }} [options]
 * @returns {Promise<CommonsImage[]>}
 */
export async function searchCommons(query, { limit = 8 } = {}) {
  const phrase = query.trim();
  if (!phrase) return [];

  const key = phrase.toLowerCase();
  const now = Date.now();
  const hit = memory.get(key);
  if (hit && now - hit.at < TTL) return hit.value;

  const storageKey = CACHE_PREFIX + key;
  try {
    const raw = sessionStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (now - parsed.at < TTL) {
        memory.set(key, parsed);
        return parsed.value;
      }
    }
  } catch {
    /* storage may be unavailable */
  }

  const params = new URLSearchParams({
    action: "query",
    format: "json",
    origin: "*",
    generator: "search",
    gsrsearch: `filetype:bitmap ${phrase}`,
    gsrnamespace: "6",
    gsrlimit: "12",
    prop: "imageinfo",
    iiprop: "url|size|extmetadata",
    iiurlwidth: "1600",
    iiextmetadatafilter: "LicenseShortName|Artist",
  });

  const payload = await jsonFetch(`${COMMONS}?${params}`, { timeout: 15000 });
  const pages = Object.values(payload?.query?.pages ?? {});

  /** @type {CommonsImage[]} */
  const images = pages
    .map((/** @type {any} */ page) => {
      const info = page.imageinfo?.[0];
      if (!info) return null;
      const width = Number(info.thumbwidth || info.width || 0);
      const height = Number(info.thumbheight || info.height || 0);
      return {
        src: info.thumburl || info.url,
        width,
        height,
        title: cleanText(String(page.title).replace(/^File:/, "").replace(/\.(jpe?g|png|webp)$/i, "")),
        artist: cleanText(info.extmetadata?.Artist?.value ?? ""),
        license: cleanText(info.extmetadata?.LicenseShortName?.value ?? ""),
        page: info.descriptionurl ?? "",
      };
    })
    .filter((/** @type {CommonsImage | null} */ image) => Boolean(image))
    .filter((/** @type {CommonsImage} */ image) => image.width >= 1000 && image.height >= 560)
    .filter((/** @type {CommonsImage} */ image) => {
      const ratio = image.width / Math.max(1, image.height);
      return ratio >= 1.15 && ratio <= 2.6;
    })
    .filter((/** @type {CommonsImage} */ image) => !REJECT.test(image.title))
    .sort((/** @type {CommonsImage} */ a, /** @type {CommonsImage} */ b) => b.width * b.height - a.width * a.height)
    .filter(diverse())
    .slice(0, limit);

  memory.set(key, { at: now, value: images });
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({ at: now, value: images }));
  } catch {
    /* quota — ignore */
  }
  return images;
}
