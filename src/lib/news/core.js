/**
 * The one article shape the whole site renders.
 * Kept separate from the providers so the schema can be read at a glance.
 */

import { articleIdFromUrl, stripHtml, toTimestamp, truncate } from "./format.js";

/**
 * @typedef {object} Article
 * @property {string} id
 * @property {string} title
 * @property {string} url
 * @property {string} source
 * @property {string} domain
 * @property {string} section
 * @property {number} publishedAt
 * @property {string} image
 * @property {string} summary
 * @property {string} author
 * @property {string} kind
 * @property {number} points
 * @property {number} comments
 * @property {string} country
 * @property {string} language
 * @property {string[]} tags
 * @property {number} readingTime
 * @property {string} media       — "video" when the item is a video story
 * @property {string} videoUrl
 * @property {number} duration
 */

/**
 * @param {Partial<Article> & { title: string, url: string }} input
 * @returns {Article}
 */
export function normalise(input) {
  const url = input.url;
  return {
    id: articleIdFromUrl(url),
    title: stripHtml(input.title),
    url,
    source: input.source ?? "News index",
    domain: input.domain ?? safeHost(url),
    section: input.section ?? "world",
    publishedAt: toTimestamp(input.publishedAt ?? Date.now()),
    image: usableUrl(input.image),
    summary: truncate(stripHtml(input.summary ?? ""), 320),
    author: input.author ?? "",
    kind: input.kind ?? "wire",
    points: input.points ?? 0,
    comments: input.comments ?? 0,
    country: input.country ?? "",
    language: input.language ?? "English",
    tags: input.tags ?? [],
    readingTime: input.readingTime ?? 0,
    media: input.media ?? "article",
    videoUrl: input.videoUrl ?? "",
    duration: input.duration ?? 0,
  };
}

/** @param {string} url */
export function safeHost(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/**
 * Feeds in the wild publish `src="undefined"`, protocol-relative URLs and
 * 1×1 tracking pixels. Only absolute https URLs survive.
 * @param {string} [url]
 */
export function usableUrl(url = "") {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!/^https:\/\//i.test(trimmed)) {
    if (/^\/\//.test(trimmed)) return `https:${trimmed}`;
    if (/^http:\/\//i.test(trimmed)) return trimmed.replace(/^http:/, "https:");
    return "";
  }
  return trimmed;
}

/** Reject images too small to survive a card. */
export function isUsableImage(url = "") {
  return (
    usableUrl(url) !== "" &&
    !/\/standard\/240\//.test(url) &&
    !/[?&]width=1[0-9]{2}\b/.test(url) &&
    !/rss-pixel|tracking/i.test(url)
  );
}

/**
 * BBC serves plain path-sized images (`/ace/standard/240/…`), so the same
 * picture can be requested at full size. Guardian CDN URLs are signed and must
 * never be touched.
 * @param {string} url
 */
export function upgradeImage(url = "") {
  if (!url) return "";
  if (/ichef\.bbci\.co\.uk/.test(url)) return url.replace(/\/ace\/(standard|ws)\/\d+\//, "/ace/$1/1024/");
  if (/s\.france24\.com/.test(url)) return url.replace(/\/w:\d+\//, "/w:1024/");
  return url;
}
