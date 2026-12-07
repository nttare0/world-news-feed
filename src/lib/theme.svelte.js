/** Light/dark theme preference, persisted and applied to <html>. */

const KEY = "ubuntu-news:theme";

/** @param {string} value */
function apply(value) {
  if (typeof document === "undefined") return;
  const dark = value === "dark";
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", dark ? "#151311" : "#fbfaf8");
}

function initial() {
  if (typeof localStorage === "undefined") return "light";
  const stored = localStorage.getItem(KEY);
  if (stored === "light" || stored === "dark") return stored;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export const theme = $state({ value: initial() });

export function initTheme() {
  apply(theme.value);
}

export function toggleTheme() {
  theme.value = theme.value === "dark" ? "light" : "dark";
  apply(theme.value);
  try {
    localStorage.setItem(KEY, theme.value);
  } catch {
    /* ignore */
  }
}
