/**
 * Fills in story imagery for headlines whose feed carries no usable picture.
 *
 * Rules:
 *  1. A feed image is used exactly as published — never rewritten. (Guardian's
 *     CDN URLs are signed; changing `width=` breaks the signature and the image
 *     403s, which is what previously blanked the cards.)
 *  2. Otherwise the media APIs are searched, grouped per section — one request
 *     per desk instead of one per story.
 *  3. The first stories on a page also get a headline-specific search.
 *  4. Every library photo is credited and reused at most once per session.
 */

import { hasUsableImage, searchImages, sectionQuery, titleQuery } from "$lib/news/images.js";

/** Resolved imagery, keyed by article id. Reactive so cards update themselves. */
export const imageCache = $state({});

/** Plain bookkeeping sets — deliberately not reactive, so effects don't loop. */
const requested = new Set();
const used = new Set();

/**
 * Best image for an article: the feed's own picture, else a library result.
 * @param {{ id: string, image?: string }} article
 */
export function imageFor(article) {
  if (hasUsableImage(article)) return article.image;
  return imageCache[article.id]?.src || "";
}

/**
 * Credit for the picture actually shown (null when using the feed image).
 * @param {{ id: string, image?: string }} article
 */
export function creditFor(article) {
  if (hasUsableImage(article)) return null;
  return imageCache[article.id]?.credit ?? null;
}

/**
 * @param {string} id
 * @param {import("$lib/news/images.js").LibraryImage} image
 */
function assign(id, image) {
  imageCache[id] = {
    src: image.src,
    credit: {
      artist: image.artist || image.provider,
      license: image.license || "CC",
      page: image.page,
      provider: image.provider,
    },
  };
}

/**
 * Ensure every listed story has a picture. Safe to call repeatedly.
 *
 * @param {any[]} articles
 * @param {{ limit?: number, topN?: number }} [options]
 */
export async function hydrateImages(articles = [], { limit = 18, topN = 2 } = {}) {
  const targets = articles
    .filter((article) => article?.id && !hasUsableImage(article) && !requested.has(article.id))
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
      /** @type {import("$lib/news/images.js").LibraryImage[]} */
      let pool = [];
      try {
        pool = await searchImages(sectionQuery(section), Math.min(12, list.length + 4));
      } catch {
        pool = [];
      }

      // Fill the list from the section pool first, so every card has a picture
      // as soon as the first search lands.
      let cursor = 0;
      for (const article of list) {
        while (cursor < pool.length && used.has(pool[cursor].src)) cursor += 1;
        const image = pool[cursor];
        if (!image) break;
        used.add(image.src);
        assign(article.id, image);
        cursor += 1;
      }

      // Then improve the best slots with headline-specific searches. These run
      // *in parallel*: run one after another, a nine-story desk waited on nine
      // sequential searches before the last card settled — which is a large
      // part of why pages felt slow to finish.
      const tops = list.slice(0, topN);
      await Promise.all(
        tops.map(async (article) => {
          try {
            const [best] = await searchImages(titleQuery(article.title), 4);
            if (best && !used.has(best.src)) {
              used.add(best.src);
              assign(article.id, best);
            }
          } catch {
            /* keep the section image */
          }
        }),
      );
    }),
  );
}
