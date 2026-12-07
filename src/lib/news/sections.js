/** Editorial metadata for sections, shared by nav and pages. */

export const SECTIONS = [
  { slug: "world", label: "World", blurb: "Global politics, conflict and diplomacy." },
  { slug: "politics", label: "Politics", blurb: "Elections, power and policy." },
  { slug: "business", label: "Business", blurb: "Markets, companies and the economy." },
  { slug: "technology", label: "Technology", blurb: "Products, platforms and the people building them." },
  { slug: "science", label: "Science", blurb: "Research, spaceflight and discovery." },
  { slug: "sport", label: "Sport", blurb: "Results, tournaments and the stories behind them." },
  { slug: "culture", label: "Culture", blurb: "Film, music, books and the arts." },
  { slug: "environment", label: "Environment", blurb: "Climate, energy and the natural world." },
];

/** @param {string} slug */
export function sectionLabel(slug) {
  return SECTIONS.find((section) => section.slug === slug)?.label ?? "News";
}

/** Primary navigation (a curated subset). */
export const NAV = ["world", "politics", "business", "technology", "science", "sport"];
