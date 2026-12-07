/**
 * Tiny hash router for Svelte 5.
 * Hash routing keeps the app deployable to any static host (Vercel, GitHub
 * Pages, S3) with no rewrite rules, and keeps deep links shareable.
 */

/** @typedef {{ path: string, segments: string[], params: URLSearchParams, hash: string }} Route */

/**
 * @param {string} [hashValue]
 * @returns {Route}
 */
export function parseRoute(hashValue = "") {
  const raw = hashValue.replace(/^#/, "") || "/";
  const [pathPart, queryPart = ""] = raw.split("?");
  const path = pathPart.startsWith("/") ? pathPart : `/${pathPart}`;
  return {
    path: path.replace(/\/+$/, "") || "/",
    segments: path.split("/").filter(Boolean),
    params: new URLSearchParams(queryPart),
    hash: raw,
  };
}

/** Reactive router state. Import as `router`. */
export const router = $state({
  route: parseRoute(typeof window === "undefined" ? "/" : window.location.hash),
});

/** Start listening for hash changes. Safe to call once from main.js. */
export function startRouter() {
  const sync = () => {
    router.route = parseRoute(window.location.hash);
    if (typeof window.scrollTo === "function") {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  };
  window.addEventListener("hashchange", sync);
  sync();
  return () => window.removeEventListener("hashchange", sync);
}

/**
 * Navigate programmatically.
 * @param {string} path e.g. "/search?q=kenya"
 */
export function navigate(path) {
  const next = path.startsWith("#") ? path : `#${path}`;
  if (window.location.hash === next) {
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    return;
  }
  window.location.hash = next;
}

/** @param {string} path @param {URLSearchParams | Record<string, string>} [params] */
export function href(path, params) {
  if (!params) return `#${path}`;
  const search = params instanceof URLSearchParams ? params : new URLSearchParams(params);
  const query = search.toString();
  return `#${path}${query ? `?${query}` : ""}`;
}

export const ROUTES = {
  home: "/",
  latest: "/latest",
  search: "/search",
  article: "/article",
  section: (/** @type {string} */ slug) => `/section/${slug}`,
};
