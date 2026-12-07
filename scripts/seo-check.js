/**
 * Verifies the metadata a crawler would see for each route:
 * one tag per property, absolute https og:image, canonical present,
 * and title/description lengths inside the recommended limits.
 */
import { render } from "svelte/server";
import Home from "../src/routes/Home.svelte";
import Section from "../src/routes/Section.svelte";
import Latest from "../src/routes/Latest.svelte";
import Video from "../src/routes/Video.svelte";
import Search from "../src/routes/Search.svelte";
import About from "../src/routes/About.svelte";
import Status from "../src/routes/Status.svelte";
import NotFound from "../src/routes/NotFound.svelte";
import Article from "../src/routes/Article.svelte";
import Sport from "../src/routes/Sport.svelte";
import Match from "../src/routes/Match.svelte";

const routes = [
  ["/", Home, {}],
  ["/section/world", Section, { slug: "world" }],
  ["/latest", Latest, {}],
  ["/video", Video, {}],
  ["/search?q=kenya", Search, { query: "kenya" }],
  ["/about", About, {}],
  ["/status", Status, {}],
  ["/nope", NotFound, {}],
  ["/article/x1", Article, { id: "x1" }],
  ["/sport", Sport, { slug: "premier-league" }],
  ["/sport/match/401879212", Match, { competition: "premier-league", eventId: "401879212" }],
];

const REQUIRED = ["og:title", "og:description", "og:image", "og:site_name", "og:type", "og:url"];
let failures = 0;

function attr(attrs, name) {
  const m = new RegExp(`${name}="([^"]*)"`).exec(attrs);
  return m ? m[1] : "";
}

for (const [route, Component, props] of routes) {
  const { head } = render(Component, { props });
  const tags = [...head.matchAll(/<(meta|link)\s([^>]*?)\/?>/g)].map((m) => ({ tag: m[1], attrs: m[2] }));

  const meta = (key) =>
    tags.filter((t) => attr(t.attrs, "property") === key || attr(t.attrs, "name") === key)
      .map((t) => attr(t.attrs, "content"));

  const problems = [];

  // Exactly one of each required property.
  for (const key of REQUIRED) {
    const found = meta(key);
    if (found.length === 0) problems.push(`missing ${key}`);
    if (found.length > 1) problems.push(`duplicate ${key} (${found.length})`);
  }
  for (const key of ["description", "twitter:card", "twitter:image", "twitter:title"]) {
    if (meta(key).length !== 1) problems.push(`${key} count=${meta(key).length}`);
  }

  const ogImage = meta("og:image")[0] ?? "";
  if (!/^https:\/\/[\w.-]+\/[\w./-]+\.(png|jpe?g)$/i.test(ogImage)) problems.push(`og:image not absolute png/jpg: ${ogImage}`);
  if (!/^https:\/\//.test(meta("twitter:image")[0] ?? "")) problems.push("twitter:image not absolute");

  const canonical = tags.filter((t) => t.tag === "link" && attr(t.attrs, "rel") === "canonical");
  if (canonical.length !== 1) problems.push(`canonical count=${canonical.length}`);

  const icon = tags.filter((t) => t.tag === "link" && attr(t.attrs, "rel") === "icon");
  if (icon.length === 0) problems.push("no icon link");

  const title = (meta("og:title")[0] ?? "").length;
  const desc = (meta("og:description")[0] ?? "").length;
  const htmlTitle = (/<title>([\s\S]*?)<\/title>/.exec(head) ?? [])[1] ?? "";
  if (title > 90) problems.push(`og:title ${title} > 90`);
  if (desc > 200) problems.push(`og:description ${desc} > 200`);
  if (htmlTitle.length < 15 || htmlTitle.length > 60) problems.push(`<title> length ${htmlTitle.length} (15-60)`);
  const metaDesc = (meta("description")[0] ?? "").length;
  if (metaDesc < 50 || metaDesc > 160) problems.push(`description length ${metaDesc} (50-160)`);

  failures += problems.length;
  const status = problems.length ? "FAIL" : "ok  ";
  console.log(`${status} ${route.padEnd(20)} title=${htmlTitle.length} desc=${metaDesc} og:title=${title} og:desc=${desc}`);
  for (const problem of problems) console.log(`     · ${problem}`);
}

console.log(failures ? `\n${failures} problem(s)` : "\nall metadata checks passed");
process.exit(failures ? 1 : 0);
