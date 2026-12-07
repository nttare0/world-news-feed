import { render } from "svelte/server";
import Home from "../src/routes/Home.svelte";
import Section from "../src/routes/Section.svelte";
import Latest from "../src/routes/Latest.svelte";
import Search from "../src/routes/Search.svelte";
import About from "../src/routes/About.svelte";
import Status from "../src/routes/Status.svelte";
import Video from "../src/routes/Video.svelte";
import NotFound from "../src/routes/NotFound.svelte";
import Article from "../src/routes/Article.svelte";
import Sport from "../src/routes/Sport.svelte";
import Match from "../src/routes/Match.svelte";
import StoryCard from "../src/lib/components/news/StoryCard.svelte";

const article = {
  id: "x1", title: "Global summit reaches historic agreement on emissions",
  url: "https://example.com/story", source: "The Guardian", domain: "theguardian.com",
  section: "world", publishedAt: Date.now() - 3600e3, image: "", summary: "World leaders agreed",
  author: "Jane Doe", kind: "guardian", points: 0, comments: 0, country: "", language: "English",
};

const cases = [
  ["Home", Home, {}],
  ["Section", Section, { slug: "world" }],
  ["Latest", Latest, {}],
  ["Search", Search, { query: "kenya" }],
  ["Video", Video, {}],
  ["About", About, {}],
  ["Status", Status, {}],
  ["NotFound", NotFound, {}],
  ["Article", Article, { id: "x1" }],
  ["Sport", Sport, { slug: "premier-league" }],
  ["Match", Match, { competition: "premier-league", eventId: "401879212" }],
  ["StoryCard lead", StoryCard, { article, variant: "lead" }],
  ["StoryCard list", StoryCard, { article, variant: "list" }],
];

let failed = 0;
for (const [name, Component, props] of cases) {
  try {
    const { body } = render(Component, { props });
    const suspicious = /\bNaN\b|\[object Object\]/.test(body);
    console.log(`ok   ${name.padEnd(18)} ${String(body.length).padStart(6)} bytes${suspicious ? "  ⚠ suspicious output" : ""}`);
  } catch (error) {
    failed += 1;
    console.log(`FAIL ${name.padEnd(18)} ${error.message.split("\n")[0]}`);
  }
}
process.exit(failed ? 1 : 0);
