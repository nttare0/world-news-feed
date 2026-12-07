/**
 * Story imagery from open media libraries.
 *
 * Many feeds ship no usable picture (the global wire usually doesn't, and some
 * CDNs serve signed URLs that break if touched). A story's own feed image is
 * always preferred and used exactly as published; only when there is none do we
 * search an open library, where every result carries a creator and a licence so
 * the picture can be credited.
 *
 * Providers: Wikimedia Commons (first choice — everything on it is freely
 * licensed), then Openverse (aggregates Flickr/Wikimedia and others).
 */

import { jsonFetch, isUsableImage } from "./api.js";

const TTL = 24 * 60 * 60 * 1000;

/** @typedef {{ src: string, width: number, height: number, title: string, artist: string, license: string, page: string, provider: string }} LibraryImage */

/** @type {Map<string, { at: number, value: LibraryImage[] }>} */
const memory = new Map();

/** Titles that are technically images but wrong for a news story. */
const REJECT = new RegExp(
  [
    "map", "diagram", "chart", "graph", "logo", "flag", "coat[ _]of[ _]arms", "seal",
    "poster", "screenshot", "infographic", "banknote", "stamp", "icon", "sprite",
    "signature", "banner", "montage", "collage", "timeline", "comparison", "table",
    "plaque", "certificate", "document", "scan",
  ].join("|"),
  "i",
);

const STOPWORDS = new Set(
  ("the a an and or of in on at to for from with by as is are was were be been it its this that these those " +
    "after before over under new says say said will would could can may amid into than then there their they " +
    "he she his her we you our your not no but if while about against between during without more most also " +
    "up out just now today week year years day days first last two three one told tells")
    .split(" "),
);

/** Topical fallback queries per desk. */
const SECTION_QUERIES = {
  world: "United Nations conference",
  politics: "parliament building",
  business: "stock exchange trading floor",
  technology: "data centre servers",
  science: "space launch rocket",
  sport: "football stadium crowd",
  culture: "art gallery exhibition",
  environment: "wind turbines landscape",
  search: "city skyline aerial",
};

/**
 * Turn a headline into a short search phrase (4 meaningful words).
 * @param {string} title
 */
export function titleQuery(title = "") {
  return String(title)
    .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOPWORDS.has(word.toLowerCase()))
    .slice(0, 4)
    .join(" ");
}

/** @param {string} section */
export function sectionQuery(section = "world") {
  return SECTION_QUERIES[/** @type {keyof SECTION_QUERIES} */ (section)] ?? SECTION_QUERIES.world;
}

/** Does this article already have a picture we can show as-is? */
export function hasUsableImage(article) {
  return Boolean(article?.image && isUsableImage(article.image));
}

/* -------------------------------------------------------------------------- */
/* Caching                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * @param {string} key
 * @param {() => Promise<LibraryImage[]>} loader
 */
async function cached(key, loader) {
  const now = Date.now();
  const hit = memory.get(key);
  if (hit && now - hit.at < TTL) return hit.value;

  const storageKey = `ubuntu-news:img:${key}`;
  try {
    const raw = sessionStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (now - parsed.at < TTL) {
        memory.set(key, parsed);
        return /** @type {LibraryImage[]} */ (parsed.value);
      }
    }
  } catch {
    /* storage unavailable */
  }

  const value = await loader();
  memory.set(key, { at: now, value });
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({ at: now, value }));
  } catch {
    /* ignore */
  }
  return value;
}

/* -------------------------------------------------------------------------- */
/* Providers                                                                  */
/* -------------------------------------------------------------------------- */

/** Strip the small amount of HTML library metadata contains. */
function cleanText(value = "") {
  return String(value)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Commons search, landscape photographs only.
 * @param {string} query
 * @param {number} limit
 * @returns {Promise<LibraryImage[]>}
 */
async function searchCommons(query, limit) {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    origin: "*",
    generator: "search",
    gsrsearch: `filetype:bitmap ${query}`,
    gsrnamespace: "6",
    gsrlimit: "14",
    prop: "imageinfo",
    iiprop: "url|size|extmetadata",
    iiurlwidth: "1600",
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
        src: info.thumburl || info.url,
        width: Number(info.thumbwidth || info.width || 0),
        height: Number(info.thumbheight || info.height || 0),
        title: cleanText(String(page.title).replace(/^File:/, "").replace(/\.(jpe?g|png|webp)$/i, "")),
        artist: cleanText(info.extmetadata?.Artist?.value ?? ""),
        license: cleanText(info.extmetadata?.LicenseShortName?.value ?? "") || "CC",
        page: info.descriptionurl ?? "",
        provider: "Wikimedia Commons",
      };
    })
    .filter((/** @type {LibraryImage | null} */ v) => Boolean(v))
    .filter(goodShape)
    .filter((/** @type {LibraryImage} */ v) => !REJECT.test(v.title))
    .sort((/** @type {LibraryImage} */ a, /** @type {LibraryImage} */ b) => b.width * b.height - a.width * a.height)
    .filter(diverse())
    .slice(0, limit);
}

/**
 * Openverse aggregate search — a second opinion when Commons has nothing.
 * @param {string} query
 * @param {number} limit
 * @returns {Promise<LibraryImage[]>}
 */
async function searchOpenverse(query, limit) {
  const params = new URLSearchParams({
    q: query,
    page_size: "20",
    license_type: "all-cc",
    mature: "false",
  });
  const payload = await jsonFetch(`https://api.openverse.org/v1/images/?${params}`, {
    timeout: 15000,
  });
  const results = payload?.results ?? [];
  return results
    .map((/** @type {any} */ item) => ({
      src: item.url,
      width: Number(item.width ?? 0),
      height: Number(item.height ?? 0),
      title: cleanText(item.title ?? ""),
      artist: cleanText(item.creator ?? ""),
      license: String(item.license ?? "cc").toUpperCase() + (item.license_version ? ` ${item.license_version}` : ""),
      page: item.foreign_landing_url || item.detail_url || "",
      provider: "Openverse",
    }))
    .filter((/** @type {LibraryImage} */ v) => Boolean(v.src))
    .filter(goodShape)
    .filter((/** @type {LibraryImage} */ v) => !REJECT.test(v.title))
    .sort((/** @type {LibraryImage} */ a, /** @type {LibraryImage} */ b) => b.width * b.height - a.width * a.height)
    .filter(diverse())
    .slice(0, limit);
}

/** Landscape, big enough for a card, sane aspect ratio. */
function goodShape(/** @type {LibraryImage} */ image) {
  if (image.width < 900 || image.height < 500) return false;
  const ratio = image.width / Math.max(1, image.height);
  return ratio >= 1.15 && ratio <= 2.6;
}

/**
 * Commons search often returns bursts of near-identical frames from one
 * photographer. Keep one per title stem, at most two per artist.
 */
function diverse() {
  const seenStems = new Set();
  const perArtist = new Map();
  return (/** @type {LibraryImage} */ image) => {
    const stem = image.title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 3)
      .join(" ");
    if (stem && seenStems.has(stem)) return false;
    if (stem) seenStems.add(stem);

    const artist = (image.artist || "unknown").toLowerCase();
    const count = perArtist.get(artist) ?? 0;
    if (count >= 2) return false;
    perArtist.set(artist, count + 1);
    return true;
  };
}

/**
 * Search every provider and merge them, Commons first.
 * @param {string} query
 * @param {number} [limit]
 * @returns {Promise<LibraryImage[]>}
 */
export async function searchImages(query, limit = 8) {
  const phrase = String(query).trim();
  if (!phrase) return [];

  return cached(`${phrase.toLowerCase()}:${limit}`, async () => {
    const results = await Promise.allSettled([
      searchCommons(phrase, limit),
      searchOpenverse(phrase, limit),
    ]);

    const seen = new Set();
    /** @type {LibraryImage[]} */
    const merged = [];
    // Commons results first, then Openverse as backup.
    for (const result of results) {
      if (result.status !== "fulfilled") continue;
      for (const image of result.value) {
        if (seen.has(image.src)) continue;
        seen.add(image.src);
        merged.push(image);
      }
    }
    return merged;
  });
}

/** Backwards-compatible alias. */
export const searchCommonsOnly = searchCommons;
