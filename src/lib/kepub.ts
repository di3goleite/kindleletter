import JSZip from "jszip";
import * as cheerio from "cheerio";
import { KOBO_CSS } from "./epub/css";

type HtmlNode = {
  type: string;
  data?: string;
  tagName?: string;
  attribs?: Record<string, string>;
  children?: HtmlNode[];
};

const SKIP_TAGS = new Set(["script", "style", "title", "head", "svg", "math"]);
const BLOCK_TAGS = new Set(["p", "h1", "h2", "h3", "h4", "h5", "h6", "li", "blockquote", "td", "th", "figcaption", "dt", "dd"]);

function isElement(node: HtmlNode): boolean {
  return node.type === "tag";
}

function sentenceChunks(text: string): string[] {
  const parts = text.split(/(?<=[.!?…。！？]["'”’)]?)\s+/);
  return parts.filter((part) => part.length > 0);
}

function wrapTextNode(
  $: cheerio.CheerioAPI,
  node: HtmlNode,
  nextId: () => string,
): void {
  if (node.type !== "text" || !node.data) return;
  const raw = node.data;
  if (!raw.trim()) return;
  const chunks = sentenceChunks(raw);
  if (chunks.length === 0) return;
  const replacement = chunks
    .map((chunk, index) => {
      const suffix = index < chunks.length - 1 && !/\s$/.test(chunk) ? " " : "";
      const id = nextId();
      return `<span class="koboSpan" id="${id}">${escapeXml(chunk + suffix)}</span>`;
    })
    .join("");
  $(node as never).replaceWith(replacement);
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function walk(
  $: cheerio.CheerioAPI,
  node: HtmlNode,
  state: { paragraph: number; sentence: number },
): void {
  if (node.type === "text") {
    wrapTextNode($, node, () => {
      state.sentence += 1;
      return `kobo.${state.paragraph}.${state.sentence}`;
    });
    return;
  }
  if (!isElement(node)) return;
  const tag = node.tagName?.toLowerCase() ?? "";
  if (SKIP_TAGS.has(tag)) return;
  if (tag === "span" && (node.attribs?.class || "").split(/\s+/).includes("koboSpan")) return;
  if (BLOCK_TAGS.has(tag)) {
    state.paragraph += 1;
    state.sentence = 0;
  }
  const children = [...(node.children ?? [])];
  for (const child of children) {
    walk($, child, state);
  }
}

export function injectKoboSpans(html: string): string {
  const $ = cheerio.load(html, { xml: true });
  const body = $("body").get(0) as HtmlNode | undefined;
  if (!body) return html;
  const state = { paragraph: 0, sentence: 0 };
  walk($, body, state);
  const rendered = $.xml();
  if (rendered.includes("koboSpan")) return rendered;
  return html;
}

function isMarkupFile(name: string): boolean {
  return /\.(xhtml|html|htm)$/i.test(name) && !name.startsWith("META-INF/");
}

export async function epubToKepub(epub: Buffer): Promise<Buffer> {
  const zip = await JSZip.loadAsync(epub);
  const names = Object.keys(zip.files);
  for (const name of names) {
    const file = zip.files[name];
    if (!file || file.dir) continue;
    if (name === "OEBPS/styles.css" || name.endsWith("/styles.css") || name === "styles.css") {
      const css = await file.async("string");
      if (!css.includes("koboSpan")) {
        zip.file(name, `${css}\n${KOBO_CSS}\n`);
      }
      continue;
    }
    if (!isMarkupFile(name)) continue;
    const html = await file.async("string");
    zip.file(name, injectKoboSpans(html));
  }

  const mimetype = zip.file("mimetype");
  if (mimetype) {
    zip.file("mimetype", await mimetype.async("uint8array"), { compression: "STORE" });
  }

  const bytes = await zip.generateAsync({
    type: "nodebuffer",
    mimeType: "application/epub+zip",
    compression: "DEFLATE",
    compressionOptions: { level: 9 },
  });
  return bytes;
}

export function kepubFilename(title: string): string {
  return `${title.replace(/[^\w.-]+/g, "-")}.kepub.epub`;
}

export function epubFilename(title: string): string {
  return `${title.replace(/[^\w.-]+/g, "-")}.epub`;
}
