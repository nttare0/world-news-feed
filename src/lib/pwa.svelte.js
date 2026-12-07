/**
 * Installability state and service worker registration.
 *
 * The browser decides whether the app can be installed and announces it with
 * `beforeinstallprompt`; this module holds that event so a button elsewhere can
 * actually open the native prompt, rather than telling the reader to go hunting
 * in a menu.
 */

const DISMISS_KEY = "ubuntu-news:install:dismissed";

/** @typedef {"idle" | "ready" | "installed" | "unsupported" | "dismissed"} InstallState */

export const install = $state({
  /** @type {InstallState} */
  state: "idle",
  /** True once the app runs from the home screen or a desktop window. */
  standalone: false,
  /** The platform has a native prompt we can trigger. */
  canPrompt: false,
});

/** @type {any} */
let deferredPrompt = null;

function isStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.matchMedia?.("(display-mode: window-controls-overlay)").matches ||
    // iOS Safari exposes this non-standard flag instead of display-mode.
    /** @type {any} */ (window.navigator).standalone === true
  );
}

/** True on iOS, where install is a manual Share → "Add to Home Screen" step. */
export function isIos() {
  if (typeof navigator === "undefined") return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

/** @returns {boolean} whether the reader already waved the offer away */
export function wasDismissed() {
  try {
    return localStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

export function dismissInstall() {
  install.state = "dismissed";
  try {
    localStorage.setItem(DISMISS_KEY, "1");
  } catch {
    /* ignore */
  }
}

/**
 * Open the native install prompt.
 * @returns {Promise<"accepted" | "dismissed" | "unavailable">}
 */
export async function promptInstall() {
  if (!deferredPrompt) return "unavailable";
  deferredPrompt.prompt();
  const choice = await deferredPrompt.userChoice;
  deferredPrompt = null;
  install.canPrompt = false;
  install.state = choice.outcome === "accepted" ? "installed" : "dismissed";
  return choice.outcome;
}

/** Register the service worker and wire up install state. Call once from main.js. */
export function initInstall() {
  if (typeof window === "undefined") return;

  install.standalone = isStandalone();
  if (install.standalone) {
    install.state = "installed";
  } else if (wasDismissed()) {
    install.state = "dismissed";
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    // Keep the event so our own button can fire it later.
    event.preventDefault();
    deferredPrompt = event;
    install.canPrompt = true;
    if (install.state !== "installed") install.state = "ready";
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    install.canPrompt = false;
    install.state = "installed";
  });

  // Leaving standalone mode (window closed back to a tab) should re-offer, not
  // stay stuck on "installed".
  window.matchMedia?.("(display-mode: standalone)").addEventListener?.("change", (event) => {
    install.standalone = event.matches;
    if (!event.matches && install.state === "installed" && !wasDismissed()) install.state = "ready";
  });

  if (!("serviceWorker" in navigator)) {
    if (install.state === "idle") install.state = "unsupported";
    return;
  }

  // In dev the worker is served unstamped and HMR makes its cache meaningless,
  // so registration is a production concern only. `import.meta.env` is defined
  // by Vite; the fallback keeps plain-node imports (the checks) working.
  if (import.meta.env?.DEV) return;

  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then((registration) => {
        // A worker that was already waiting when this page loaded is a fix the
        // reader has not picked up yet — usually because they were mid-session
        // when it shipped. Applying it *now*, during load, is safe: nothing has
        // been typed or scrolled yet. The alternative is a stale worker serving
        // a stale bug until the tab is closed, which is exactly how a broken
        // worker outlives its fix.
        if (registration.waiting && navigator.serviceWorker.controller) {
          registration.waiting.postMessage({ type: "SKIP_WAITING" });
        }

        registration.addEventListener("updatefound", () => {
          const next = registration.installing;
          next?.addEventListener("statechange", () => {
            if (next.state === "installed" && navigator.serviceWorker.controller) {
              // Found after load: offer it instead of reloading underneath the
              // reader, who may now be reading an article.
              pendingUpdate.value = true;
            }
          });
        });
      })
      .catch(() => {
        if (install.state === "idle") install.state = "unsupported";
      });
  });

  // Once a new worker takes control, reload exactly once so the page runs the
  // code that matches it. Guarded, because `controllerchange` also fires on the
  // very first registration when there was no controller before.
  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController || reloaded) return;
    reloaded = true;
    window.location.reload();
  });
}

/** True when a new build is waiting for the reader to accept it. */
export const pendingUpdate = $state({ value: false });

/** Activate the waiting worker and reload onto the new build. */
export async function applyUpdate() {
  const registration = await navigator.serviceWorker?.getRegistration();
  registration?.waiting?.postMessage({ type: "SKIP_WAITING" });
  pendingUpdate.value = false;
  // `controllerchange` fires once the new worker takes the page; reload then.
  navigator.serviceWorker?.addEventListener("controllerchange", () => window.location.reload(), {
    once: true,
  });
  // Belt and braces: if the swap is instant, reload anyway shortly after.
  setTimeout(() => window.location.reload(), 1200);
}
