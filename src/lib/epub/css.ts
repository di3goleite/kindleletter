import type { LayoutPreset } from "../devices";

export const EPUB_CSS = `
body { font-family: serif; line-height: 1.45; margin: 0 0.35em; color: #111; }
h1, h2, h3 { font-family: serif; line-height: 1.15; page-break-after: avoid; }
h1 { font-size: 1.45em; margin: 0.2em 0 0.4em; }
h2 { font-size: 1.2em; margin: 1em 0 0.4em; }
p { margin: 0 0 0.75em; }
a { color: #111; }
img { max-width: 100%; height: auto; }
.mast { text-align: center; border-top: 4px solid #111; border-bottom: 4px solid #111; padding: 0.55em 0 0.7em; margin: 0.2em 0 0.9em; }
.kicker { letter-spacing: 0.18em; text-transform: uppercase; font-size: 0.68em; }
.edition-name { font-size: 2.15em; font-weight: bold; margin: 0.08em 0 0.12em; letter-spacing: -0.02em; }
.meta { font-size: 0.82em; }
.rule { border: 0; border-top: 1px solid #111; margin: 0.8em 0; }
.section-label { letter-spacing: 0.16em; text-transform: uppercase; font-size: 0.72em; margin: 0.85em 0 0.25em; font-weight: bold; }
.toc-item { margin: 0 0 0.45em; }
.num { font-weight: bold; }
.why { font-style: italic; margin: 0.4em 0 0.8em; }
.byline { font-size: 0.85em; margin-bottom: 0.8em; }
.takeaways { border-top: 1px solid #111; padding-top: 0.6em; margin-top: 1.2em; }
.feedback { font-size: 0.85em; margin-top: 1em; }
.caption { font-size: 0.8em; font-style: italic; }
.front-item { margin: 0 0 1em; }
.qr { text-align: center; margin: 0.8em 0; }
.small { font-size: 0.8em; }
`.trim();

export const EPUB_CSS_POCKET = `
body { font-family: serif; line-height: 1.38; margin: 0 0.12em; color: #000; }
h1, h2, h3 { font-family: serif; line-height: 1.12; page-break-after: avoid; }
h1 { font-size: 1.22em; margin: 0.12em 0 0.28em; }
h2 { font-size: 1.08em; margin: 0.7em 0 0.28em; }
p { margin: 0 0 0.55em; }
a { color: #000; }
img { max-width: 100%; height: auto; }
.mast { text-align: center; border-top: 2px solid #000; border-bottom: 2px solid #000; padding: 0.28em 0 0.38em; margin: 0.1em 0 0.55em; }
.kicker { letter-spacing: 0.12em; text-transform: uppercase; font-size: 0.62em; }
.edition-name { font-size: 1.52em; font-weight: bold; margin: 0.04em 0 0.08em; letter-spacing: -0.02em; }
.meta { font-size: 0.76em; }
.rule { border: 0; border-top: 1px solid #000; margin: 0.55em 0; }
.section-label { letter-spacing: 0.12em; text-transform: uppercase; font-size: 0.66em; margin: 0.55em 0 0.18em; font-weight: bold; }
.toc-item { margin: 0 0 0.32em; }
.num { font-weight: bold; }
.why { font-style: italic; margin: 0.28em 0 0.55em; }
.byline { font-size: 0.78em; margin-bottom: 0.55em; }
.takeaways { border-top: 1px solid #000; padding-top: 0.4em; margin-top: 0.8em; }
.feedback { font-size: 0.78em; margin-top: 0.7em; }
.caption { font-size: 0.74em; font-style: italic; }
.front-item { margin: 0 0 0.7em; }
.qr { text-align: center; margin: 0.5em 0; }
.qr img { width: 112px; height: 112px; }
.small { font-size: 0.74em; }
`.trim();

export const KOBO_CSS = `
span.koboSpan { }
`.trim();

export function epubCss(layout: LayoutPreset = "standard"): string {
  return layout === "pocket" ? EPUB_CSS_POCKET : EPUB_CSS;
}

export function imageSize(layout: LayoutPreset = "standard"): { width: number; height: number; qr: number } {
  if (layout === "pocket") return { width: 480, height: 640, qr: 120 };
  return { width: 1200, height: 1600, qr: 180 };
}
