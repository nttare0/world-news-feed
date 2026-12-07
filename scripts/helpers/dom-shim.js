/**
 * Tiny XML DOM for the feed tests.
 *
 * The browser has `DOMParser`; Node does not, and the project deliberately has
 * no runtime dependencies. This implements only the surface `parseFeed()` uses:
 * `getElementsByTagName`, `getAttribute`, `textContent` and a `parsererror`
 * marker for malformed input. It is a test harness, never shipped to the app.
 */

/**
 * Only genuinely void markup. RSS `<link>` and `<guid>` are container elements
 * (`<link>https://…</link>`) and must not be treated as self-closing.
 */
const VOID = new Set(["br", "img", "hr", "meta"]);

class Node {
  /** @param {string} name */
  constructor(name) {
    this.name = name;
    this.children = /** @type {Node[]} */ ([]);
    /** @type {Record<string, string>} */
    this.attributes = {};
    this.text = "";
  }

  /** @param {string} qualifiedName */
  getAttribute(qualifiedName) {
    return this.attributes[qualifiedName] ?? null;
  }

  get textContent() {
    const nested = this.children.map((child) => child.textContent).join("");
    return this.text + nested;
  }

  /** @param {string} tag */
  getElementsByTagName(tag) {
    /** @type {Node[]} */
    const out = [];
    for (const child of this.children) {
      if (child.name === tag) out.push(child);
      out.push(...child.getElementsByTagName(tag));
    }
    return out;
  }
}

/** @param {string} raw */
function decode(raw) {
  return raw
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

/** @param {string} source */
function parse(source) {
  const root = new Node("#document");
  /** @type {Node[]} */
  const stack = [root];
  let index = 0;

  while (index < source.length) {
    const open = source.indexOf("<", index);
    if (open === -1) {
      stack[stack.length - 1].text += decode(source.slice(index));
      break;
    }
    if (open > index) stack[stack.length - 1].text += decode(source.slice(index, open));

    if (source.startsWith("<!--", open)) {
      const end = source.indexOf("-->", open);
      if (end === -1) throw new Error("unclosed comment");
      index = end + 3;
      continue;
    }
    if (source.startsWith("<![CDATA[", open)) {
      const end = source.indexOf("]]>", open);
      if (end === -1) throw new Error("unclosed CDATA");
      stack[stack.length - 1].text += source.slice(open + 9, end);
      index = end + 3;
      continue;
    }
    if (source.startsWith("<?", open) || source.startsWith("<!", open)) {
      const end = source.indexOf(">", open);
      if (end === -1) throw new Error("unclosed processing instruction");
      index = end + 1;
      continue;
    }

    const close = source.indexOf(">", open);
    if (close === -1) throw new Error("unclosed tag");
    const raw = source.slice(open + 1, close).trim();
    index = close + 1;

    if (raw.startsWith("/")) {
      const name = raw.slice(1).trim();
      // Unwind to the matching element, tolerating a stray unclosed child.
      const at = stack.findLastIndex((node) => node.name === name);
      if (at < 1) throw new Error(`mismatched tag </${name}>`);
      stack.length = at;
      continue;
    }

    const selfClosing = raw.endsWith("/");
    const body = selfClosing ? raw.slice(0, -1).trim() : raw;
    const spaceAt = body.search(/\s/);
    const name = spaceAt === -1 ? body : body.slice(0, spaceAt);
    const node = new Node(name);
    for (const match of body.slice(name.length).matchAll(/([\w:.-]+)\s*=\s*"([^"]*)"/g)) {
      node.attributes[match[1]] = decode(match[2]);
    }
    stack[stack.length - 1].children.push(node);
    if (!selfClosing && !VOID.has(name)) stack.push(node);
  }

  if (stack.length !== 1) throw new Error("unclosed element");
  return root;
}

export class XMLParser extends Node {}

/**
 * Stand-in for the browser's `DOMParser`, limited to `text/xml`.
 * A syntax error yields a document containing a `parsererror` element, exactly
 * as browsers do — which is what `parseFeed()` checks for.
 */
export class DOMParserShim {
  /** @param {string} source */
  parseFromString(source) {
    try {
      return parse(source);
    } catch {
      const doc = new Node("#document");
      doc.children.push(new Node("parsererror"));
      return doc;
    }
  }
}

/** Count items in a fixture, used to assert the shim itself works. */
export function itemCount(xml) {
  const doc = new DOMParserShim().parseFromString(xml);
  return doc.getElementsByTagName("item").length;
}
