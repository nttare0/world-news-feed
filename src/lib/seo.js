/**
 * Search + social metadata.
 *
 * Each page renders `<Seo … />`, which emits one canonical set of tags into
 * `<head>`. Values come from `index.html` by default (title, description, image,
 * site name) so a page only has to describe what is different about itself.
 */

export const SITE = {
  name: "Ubuntu News",
  url: "https://news500.netlify.app/",
  image: "https://news500.netlify.app/og-image.png",
  imageWidth: 1200,
  imageHeight: 630,
  title: "Ubuntu News — Live world news, photography and video",
  description:
    "Ubuntu News gathers live headlines, photography and video from open news indexes across world, politics, business, technology, science and sport.",
};

/** Trim to a character budget without cutting a word in half. */
export function clampText(text = "", max = 160) {
  const value = String(text).replace(/\s+/g, " ").trim();
  if (value.length <= max) return value;
  const cut = value.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${cut.slice(0, space > max * 0.6 ? space : max - 1).trim()}…`;
}

/**
 * Route → metadata. Kept separate from components so the strings can be
 * reviewed in one place.
 * @param {string} path e.g. "/", "/section/world", "/article/…"
 * @param {{ title?: string, section?: string }} [context]
 */
export function describeRoute(path = "/", context = {}) {
  const [first, second] = path.replace(/^#/, "").split("?")[0].split("/").filter(Boolean);

  if (!first) return { title: SITE.title, description: SITE.description };

  if (first === "latest") {
    return {
      title: "Latest headlines — Ubuntu News",
      description:
        "Every story in the reading list, newest first, refreshed as the wire updates. World, politics, business, technology, science and sport.",
    };
  }

  if (first === "sport") {
    if (second === "match") {
      const name = context.competition ?? "Sport";
      return {
        title: `Match centre — ${name}`,
        description: `Scoreline, goal timeline, cards and team statistics for this ${name} fixture, read live from the provider.`,
      };
    }
    return {
      title: "Scores, fixtures and league tables — Ubuntu News",
      description:
        "Live scores, upcoming fixtures, results, league tables and match detail for football and basketball, with measured API response times.",
    };
  }

  if (first === "video") {
    return {
      title: "Video desk — Ubuntu News",
      description:
        "Spaceflight, science and world footage from open media archives, streamed from source with producer and licence shown.",
    };
  }

  if (first === "about") {
    return {
      title: "How Ubuntu News works",
      description:
        "A reading room, not a newsroom: how Ubuntu News gathers headlines, photography and video from open public APIs and credits every source.",
    };
  }

  if (first === "status") {
    return {
      title: "Live source status",
      description:
        "Every feed and API this site reads, timed from your browser, so an empty section can be told apart from a broken connection.",
    };
  }

  if (first === "search") {
    return {
      title: "Search the wire — Ubuntu News",
      description:
        "Search a live global news index covering the last seven days in 65 languages, plus community writing and discussion.",
    };
  }

  if (first === "section" && second) {
    const label = context.section || second;
    return {
      title: `${label} news — Ubuntu News`,
      description: clampText(
        `Live ${label.toLowerCase()} coverage from open news indexes: headlines, photography and video, updated continuously and linked to their original sources.`,
        160,
      ),
    };
  }

  if (first === "article") {
    return {
      title: context.title ? clampText(`${context.title} — Ubuntu News`, 90) : "Story — Ubuntu News",
      description: SITE.description,
    };
  }

  return { title: "Page not found — Ubuntu News", description: SITE.description };
}
