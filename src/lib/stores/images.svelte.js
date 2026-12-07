/**
 * Fills in story imagery from the media API for headlines whose feed carries
 * no picture (the wire and community feeds mostly don't).
 *
 * Requests are grouped per section — one Commons search per desk rather than one
 * per story — and each image is used only once per session.
 */

import { searchCommons, sectionQuery, titleQuery } from "$lib/news/images.js";

/** Resolved imagery, keyed by article id. Reactive so cards update themselves. */
export const imageCache = $state({});

/** Plain bookkeeping sets — deliberately not reactive, so effects don't loop. */
const requested = new Set();
const used = new Set();

/**
 * @param {{ id: string, image?: string, section?: string }} article
 */
export function imageFor(article) {
  return imageCache[article.id]?.src || article.image || "";
}

/**
 * @param {{ id: string }} article
 */
export function creditFor(article) {
  return imageCache[article.id]?.credit ?? null;
}

/**
 * @param {string} id
 * @param {import("$lib/news/images.js").CommonsImage} image
 */
function assign(id, image) {
  imageCache[id] = {
    src: image.src,
    credit: {
      artist: image.artist || "Wikimedia Commons contributor",
      license: image.license || "CC",
      page: image.page,
    },
  };
}

/**
 * Ensure every listed story has a picture. Safe to call repeatedly — already
 * requested stories and already used images are skipped.
 *
 * @param {any[]} articles
 * @param {{ limit?: number, topN?: number }} [options]
 */
export async function hydrateImages(articles = [], { limit = 18, topN = 2 } = {}) {
  const targets = articles
    .filter((article) => article?.id && !article.image && !requested.has(article.id))
    .slice(0, limit);
  if (!targets.length) return;

  for (const article of targets) requested.add(article.id);

  /** @type {Map<string, any[]>} */
  const bySection = new Map();
  for (const article of targets) {
    const section = article.section || "world";
    if (!bySection.has(section)) bySection.set(section, []);
    bySection.get(section)?.push(article);
  }

  await Promise.all(
    [...bySection.entries()].map(async ([section, list]) => {
      /** @type {import("$lib/news/images.js").CommonsImage[]} */
      let pool = [];
      try {
        pool = await searchCommons(sectionQuery(section), { limit: Math.min(10, list.length + 3) });
      } catch {
        pool = [];
      }

      let cursor = 0;
      for (const article of list) {
        while (cursor < pool.length && used.has(pool[cursor].src)) cursor += 1;
        const image = pool[cursor];
        if (!image) break;
        used.add(image.src);
        assign(article.id, image);
        cursor += 1;
      }

      // The first few stories matter most, so give them a headline-specific search.
      for (const article of list.slice(0, topN)) {
        try {
          const [best] = await searchCommons(titleQuery(article.title), { limit: 4 });
          if (best && !used.has(best.src)) {
            used.add(best.src);
            assign(article.id, best);
          }
        } catch {
          /* keep the section image */
        }
      }
    }),
  );
}
