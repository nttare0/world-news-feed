import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge conditional class names and resolve Tailwind conflicts.
 * Ported from shadcn-svelte (`$lib/utils`).
 * @param {...any} inputs
 */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/** @typedef {{ ref?: HTMLElement | null }} WithElementRef */
