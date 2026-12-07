/**
 * Feed regression tests — no network, no browser.
 *
 * These lock down the three things that produced empty desks:
 *   1. RSS/Atom/RDF XML must parse into real items (including namespaced
 *      `media:content` images) without a JSON bridge flattening them.
 *   2. GDPR-safe de-duplication must merge the same story carried twice.
 *   3. GDELT queries must never contain a quoted OR group or quotes inside
 *      parentheses — both are rejected outright by the API.
 *
 * Run with: npm run test:feeds
 */

import { DOMParserShim, itemCount } from "./helpers/dom-shim.js";
import { gdeltQuery, dedupe, interleave } from "../src/lib/news/api.js";
import { usableUrl, isUsableImage, upgradeImage } from "../src/lib/news/core.js";
import { normalise } from "../src/lib/news/core.js";
import { parseFeed } from "../src/lib/news/rss.js";

let passed = 0;
/** @type {string[]} */
const failures = [];

/**
 * @param {string} name
 * @param {() => void} fn
 */
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  ok   ${name}`);
  } catch (error) {
    failures.push(`${name}: ${error instanceof Error ? error.message : String(error)}`);
    console.log(`  FAIL ${name}`);
  }
}

/** @param {unknown} actual @param {unknown} expected @param {string} what */
function eq(actual, expected, what) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${what}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

/** @param {boolean} value @param {string} what */
function ok(value, what) {
  if (!value) throw new Error(what);
}

/* -------------------------------------------------------------------------- */
/* 1. RSS parsing                                                             */
/* -------------------------------------------------------------------------- */

const BBC_RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:media="http://search.yahoo.com/mrss/" version="2.0"><channel>
<title>BBC News</title>
<item>
  <title><![CDATA[Nvidia shares fall further]]></title>
  <description><![CDATA[The chipmaker said those weaknesses related to filing.]]></description>
  <link>https://www.bbc.co.uk/news/articles/abc?at_medium=RSS&amp;at_campaign=rss</link>
  <pubDate>Mon, 07 Dec 2026 17:49:22 GMT</pubDate>
  <media:thumbnail width="240" height="134" url="https://ichef.bbci.co.uk/ace/standard/240/cpsprodpb/cc9e/x.jpg"/>
</item>
<item>
  <title>Story without an image</title>
  <link>https://www.bbc.co.uk/news/articles/def</link>
  <pubDate>Mon, 07 Dec 2026 10:00:00 GMT</pubDate>
</item>
</channel></rss>`;

const GUARDIAN_RSS = `<?xml version="1.0" encoding="utf-8"?>
<rss xmlns:media="http://search.yahoo.com/mrss/" xmlns:dc="http://purl.org/dc/elements/1.1/" version="2.0"><channel>
<item>
  <title>Arrest of wildlife reserve head</title>
  <link>https://www.theguardian.com/environment/2026/dec/04/x</link>
  <description>&lt;p&gt;Justin Heath was taken into custody.&lt;/p&gt;</description>
  <dc:creator>Peter Muiruri in Nairobi</dc:creator>
  <category domain="x">Conservation</category>
  <category domain="y">Kenya</category>
  <media:content width="140" url="https://i.guim.co.uk/img/media/25ba/408_0_2915_2333/master/2915.jpg?width=140&amp;s=aa"/>
  <media:content width="700" url="https://i.guim.co.uk/img/media/25ba/408_0_2915_2333/master/2915.jpg?width=700&amp;s=bb"/>
</item>
</channel></rss>`;

const NPR_RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/" version="2.0"><channel>
<item>
  <title>Tesla and SpaceX call off a merger</title>
  <description>A merger would have consolidated power.</description>
  <pubDate>Mon, 07 Dec 2026 10:38:23 -0500</pubDate>
  <link>https://www.npr.org/2026/12/07/nx-s1-6067972/x</link>
  <content:encoded><![CDATA[<img src='https://npr.brightspotcdn.com/a.jpg' alt='x'/><p>Body</p><img src='https://media.npr.org/include/images/tracking/npr-rss-pixel.png?story=x' />]]></content:encoded>
  <dc:creator>Willa Rubin</dc:creator>
</item>
<item>
  <title>Placeholder image story</title>
  <link>https://www.npr.org/2026/12/07/nx-s1-1/y</link>
  <content:encoded><![CDATA[<img src='undefined' /><p>Body</p>]]></content:encoded>
</item>
</channel></rss>`;

const DW_RDF = `<?xml version="1.0" encoding="UTF-8"?>
<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns="http://purl.org/rss/1.0/" xmlns:dc="http://purl.org/dc/elements/1.1/">
<channel rdf:about="https://rss.dw.com/x"><title>Deutsche Welle</title><link>https://www.dw.com</link><description>DW</description></channel>
<item rdf:about="https://www.dw.com/en/a-1">
  <title>Audi greenlights US plant</title>
  <link>https://www.dw.com/en/audi-greenlights-us-plant/a-80162698</link>
  <description>German auto sector woes.</description>
  <dc:date>2026-12-07T20:47:22Z</dc:date>
</item>
</rdf:RDF>`;

const ATOM_FEED = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Example</title>
  <entry>
    <title>Atom entry</title>
    <link rel="alternate" href="https://example.org/story-1"/>
    <published>2026-12-07T12:00:00Z</published>
    <summary>A summary.</summary>
  </entry>
</feed>`;

console.log("RSS parsing");

test("BBC RSS keeps titles, links and media:thumbnail", () => {
  const items = parseFeed(BBC_RSS, DOMParserShim);
  eq(items.length, 2, "item count");
  eq(items[0].title, "Nvidia shares fall further", "title");
  ok(items[0].link.startsWith("https://www.bbc.co.uk/news/articles/abc"), "link decoded");
  ok(items[0].link.endsWith("rss"), "query string kept");
  eq(items[0].published, "Mon, 07 Dec 2026 17:49:22 GMT", "pubDate");
  ok(/ichef\.bbci\.co\.uk/.test(items[0].image), "thumbnail found");
  eq(items[1].image, "", "missing image is empty, not undefined");
});

test("Guardian picks the widest media:content", () => {
  const [item] = parseFeed(GUARDIAN_RSS, DOMParserShim);
  ok(/width=700/.test(item.image), `expected the 700px variant, got ${item.image}`);
  eq(item.categories, ["Conservation", "Kenya"], "categories");
  eq(item.author, "Peter Muiruri in Nairobi", "dc:creator");
});

test("NPR reads images out of content:encoded and drops pixels", () => {
  const items = parseFeed(NPR_RSS, DOMParserShim);
  eq(items.length, 2, "item count");
  ok(/brightspotcdn/.test(items[0].image), "html image");
  ok(!/npr-rss-pixel/.test(items[0].image), "tracking pixel rejected");
  eq(items[0].author, "Willa Rubin", "author");
  eq(items[1].image, "", "undefined src rejected");
});

test("RDF (DW) and Atom parse too", () => {
  eq(itemCount(DW_RDF), 1, "rdf items");
  const rdf = parseFeed(DW_RDF, DOMParserShim);
  eq(rdf[0].title, "Audi greenlights US plant", "rdf title");
  const atom = parseFeed(ATOM_FEED, DOMParserShim);
  eq(atom.length, 1, "atom entries");
  eq(atom[0].link, "https://example.org/story-1", "atom href");
});

test("garbage in, empty list out (never throws)", () => {
  eq(parseFeed("<html><body>502 Bad Gateway</body></html>", DOMParserShim).length, 0, "html");
  eq(parseFeed("", DOMParserShim).length, 0, "empty");
  eq(parseFeed("{{ not xml }}", DOMParserShim).length, 0, "junk");
});

/* Real-world shapes: a FRANCE 24 item and an ESPN item are structurally
   different from the BBC ones (enclosure + source; opaque guid + EST date). */

const FRANCE24_RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/" xmlns:dc="http://purl.org/dc/elements/1.1/"><channel>
<item><category>France</category><title>The stained-glass standoff at Notre-Dame</title>
<link>https://www.france24.com/en/france/20261207-notre-dame</link>
<description>Six contemporary stained-glass windows.</description>
<media:thumbnail url="https://s.france24.com/media/display/7c3f864a/w:1024/p:16x9/main.jpg"/>
<enclosure url="https://s.france24.com/media/display/7c3f864a/w:1024/p:16x9/main.jpg" type="image/jpeg" length="0"/>
<guid isPermaLink="false">db132a7a-f24f-11f1-83ce</guid>
<pubDate>Mon, 07 Dec 2026 16:10:35 GMT</pubDate><dc:creator>Lara BULLENS</dc:creator>
<source url="https://s.france24.com/x.jpg">© Ludovic Marin, Reuters</source></item>
</channel></rss>`;

const ESPN_RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/"><channel>
<item><title><![CDATA[Derby draw would dent Arsenal's title hopes]]></title>
<description><![CDATA[Arsenal's North London derby draw.]]></description>
<dc:creator><![CDATA[James Olley]]></dc:creator>
<link><![CDATA[https://www.espn.com/football/story/_/id/50705818/arsenal]]></link>
<pubDate>Mon, 7 Dec 2026 12:12:48 EST</pubDate>
<guid isPermaLink="false"><![CDATA[ZA-EN-50705818]]></guid></item>
</channel></rss>`;

test("FRANCE 24 item keeps both its enclosure image and its creator", () => {
  const [item] = parseFeed(FRANCE24_RSS, DOMParserShim);
  ok(/france24\.com\/media/.test(item.image), "image");
  eq(item.author, "Lara BULLENS", "creator");
  eq(item.categories, ["France"], "category");
});

test("ESPN keeps its link even though the guid is opaque", () => {
  const [item] = parseFeed(ESPN_RSS, DOMParserShim);
  eq(item.link, "https://www.espn.com/football/story/_/id/50705818/arsenal", "link from CDATA");
  ok(!item.link.includes("ZA-EN"), "opaque guid not used as a link");
  eq(item.published, "Mon, 7 Dec 2026 12:12:48 EST", "EST date kept verbatim");
  eq(item.author, "James Olley", "dc:creator");
});

test("an unparsable pubDate does not send a story to 1970", () => {
  const article = normalise({ title: "x", url: "https://example.org/x", publishedAt: "not a date" });
  ok(article.publishedAt > 0, "timestamp set");
  ok(Math.abs(article.publishedAt - Date.now()) < 60000, "timestamp is current");
});

/* -------------------------------------------------------------------------- */
/* 2. GDELT queries                                                           */
/* -------------------------------------------------------------------------- */

console.log("GDELT queries");

test("no quotes and no parentheses ever reach the API", () => {
  for (const input of [
    "diplomacy OR conflict OR summit",
    'election OR "parliament" OR (government)',
    "match OR tournament OR championship",
    "  ",
    "",
  ]) {
    const query = gdeltQuery(input);
    ok(!/["()]/.test(query), `query kept banned syntax: ${query}`);
    ok(!/\bOR\b/.test(query), `query kept a bare OR: ${query}`);
  }
});

test("a multi-word search becomes plain AND terms", () => {
  eq(gdeltQuery("interest rates"), "interest rates", "two words");
  eq(gdeltQuery("election OR parliament"), "election parliament", "OR dropped");
  eq(gdeltQuery('"climate change" (Africa)'), "climate change Africa", "punctuation");
  eq(gdeltQuery("a of the"), "", "stopwords removed");
});

/* -------------------------------------------------------------------------- */
/* 3. Images and merging                                                      */
/* -------------------------------------------------------------------------- */

console.log("Images and merging");

test("only absolute https images survive", () => {
  eq(usableUrl("undefined"), "", "literal undefined");
  eq(usableUrl("//ichef.bbci.co.uk/x.jpg"), "https://ichef.bbci.co.uk/x.jpg", "protocol relative");
  eq(usableUrl("http://x.com/a.jpg"), "https://x.com/a.jpg", "http upgraded");
  eq(usableUrl(""), "", "empty");
});

test("240px thumbnails are not usable, big ones are", () => {
  ok(!isUsableImage("https://ichef.bbci.co.uk/ace/standard/240/x.jpg"), "small rejected");
  ok(isUsableImage("https://ichef.bbci.co.uk/ace/standard/1024/x.jpg"), "large accepted");
  ok(!isUsableImage(""), "empty rejected");
});

test("BBC and France 24 images are sized up in the path", () => {
  eq(
    upgradeImage("https://ichef.bbci.co.uk/ace/standard/240/x.jpg"),
    "https://ichef.bbci.co.uk/ace/standard/1024/x.jpg",
    "bbc",
  );
  eq(upgradeImage("https://s.france24.com/media/display/x/w:1024/main.png"), "https://s.france24.com/media/display/x/w:1024/main.png", "france24");
  // Signed Guardian URLs must be left exactly as published.
  const signed = "https://i.guim.co.uk/img/media/25ba/master/2915.jpg?width=700&s=bb";
  eq(upgradeImage(signed), signed, "guardian untouched");
});

test("the same story from two desks is merged once", () => {
  const a = { id: "1", url: "https://x.com/a?utm=1", title: "Malaysia deports 1,450 Myanmar nationals" };
  const b = { id: "2", url: "https://x.com/a", title: "Malaysia deports 1,450 Myanmar nationals" };
  const c = { id: "3", url: "https://y.com/b", title: "A completely different headline about football" };
  const merged = dedupe([a, b, c]);
  eq(merged.length, 2, "merged count");
  eq(merged[0].id, "1", "first copy wins");
});

test("interleave keeps desks alternating", () => {
  const one = [{ url: "a1", title: "a1" }, { url: "a2", title: "a2" }];
  const two = [{ url: "b1", title: "b1" }];
  eq(interleave([one, two]).map((item) => item.url), ["a1", "b1", "a2"], "order");
});

/* -------------------------------------------------------------------------- */

console.log("");
if (failures.length) {
  console.error(`${failures.length} failed:`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}
console.log(`All ${passed} feed checks passed.`);
