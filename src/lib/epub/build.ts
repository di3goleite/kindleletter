import JSZip from "jszip";
import QRCode from "qrcode";
import { epubCss, imageSize } from "./css";
import { toKindleImage } from "./images";
import { readingMinutes } from "../pipeline/text";
import type { LayoutPreset } from "../devices";

export type EpubArticle = {
  id: string;
  title: string;
  source: string;
  author?: string;
  publishedAt?: Date | null;
  url: string;
  section: string;
  why: string;
  html: string;
  text: string;
  summary: string;
  takeaways: string[];
  imageUrl?: string;
  minutes: number;
  fullText: boolean;
  moreUrl: string;
  lessUrl: string;
};

export type EpubEdition = {
  title: string;
  editionName: string;
  editionNumber: number;
  dateLabel: string;
  language: string;
  weather?: string;
  readerName?: string;
  articles: EpubArticle[];
};

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function xhtml(title: string, body: string, language: string): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="${xmlEscape(language)}" lang="${xmlEscape(language)}">
<head>
  <meta charset="utf-8"/>
  <title>${xmlEscape(title)}</title>
  <link rel="stylesheet" type="text/css" href="styles.css"/>
</head>
<body>
${body}
</body>
</html>`;
}

function slug(index: number): string {
  return `article-${String(index + 1).padStart(2, "0")}.xhtml`;
}

export async function buildEpub(edition: EpubEdition, options?: { layout?: LayoutPreset }): Promise<Buffer> {
  const layout = options?.layout ?? "standard";
  const sizes = imageSize(layout);
  const zip = new JSZip();
  zip.file("mimetype", "application/epub+zip", { compression: "STORE" });
  zip.file(
    "META-INF/container.xml",
    `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`,
  );
  zip.file("OEBPS/styles.css", epubCss(layout));

  const images: { id: string; href: string; mime: string }[] = [];
  const articleBodies: string[] = [];

  for (let i = 0; i < edition.articles.length; i += 1) {
    const article = edition.articles[i];
    let imageTag = "";
    if (article.imageUrl) {
      const processed = await toKindleImage(article.imageUrl, sizes);
      if (processed) {
        const href = `images/img-${i + 1}.jpg`;
        zip.file(`OEBPS/${href}`, processed.bytes);
        images.push({ id: `img${i + 1}`, href, mime: processed.mime });
        imageTag = `<p><img src="${href}" alt="${xmlEscape(article.title)}"/></p>`;
      }
    }
    const qr = await QRCode.toBuffer(article.url, { type: "png", margin: 1, width: sizes.qr, color: { dark: "#000000", light: "#ffffff" } });
    const qrHref = `images/qr-${i + 1}.png`;
    zip.file(`OEBPS/${qrHref}`, qr);
    images.push({ id: `qr${i + 1}`, href: qrHref, mime: "image/png" });

    const date = article.publishedAt
      ? new Intl.DateTimeFormat(edition.language === "pt" ? "pt-BR" : "en-GB", { dateStyle: "medium" }).format(article.publishedAt)
      : "";
    const bodyHtml = article.fullText
      ? article.html || `<p>${xmlEscape(article.text)}</p>`
      : `<p>${xmlEscape(article.summary)}</p><p class="small">${edition.language === "pt" ? "Resumo. Leia o texto completo no link abaixo." : "Summary. Read the full piece at the link below."}</p>`;

    const takeaways = article.takeaways
      .map((item) => `<li>${xmlEscape(item)}</li>`)
      .join("");

    const body = `
<p class="kicker">${xmlEscape(article.section)}</p>
<h1>${xmlEscape(article.title)}</h1>
<p class="byline">${xmlEscape(article.source)}${article.author ? ` · ${xmlEscape(article.author)}` : ""}${date ? ` · ${xmlEscape(date)}` : ""} · ${article.minutes} min</p>
<p class="why">${xmlEscape(article.why)}</p>
${imageTag}
${bodyHtml}
<div class="takeaways">
  <h2>${edition.language === "pt" ? "Três pontos" : "Three takeaways"}</h2>
  <ol>${takeaways}</ol>
</div>
<p><a href="${xmlEscape(article.url)}">${edition.language === "pt" ? "Abrir o original" : "Open the original"}</a></p>
<div class="qr"><img src="${qrHref}" alt="QR code"/><p class="caption">${edition.language === "pt" ? "Aponte a câmera do celular para continuar no original." : "Scan with your phone to open the original."}</p></div>
<p class="feedback"><a href="${xmlEscape(article.moreUrl)}">${edition.language === "pt" ? "Mais como este" : "More like this"}</a> · <a href="${xmlEscape(article.lessUrl)}">${edition.language === "pt" ? "Menos como este" : "Less like this"}</a></p>
`;
    zip.file(`OEBPS/${slug(i)}`, xhtml(article.title, body, edition.language === "pt" ? "pt-BR" : "en"));
    articleBodies.push(body);
  }

  const totalMinutes = edition.articles.reduce((sum, article) => sum + article.minutes, 0);
  let lastSection = "";
  const coverList = edition.articles
    .map((article, index) => {
      const label =
        article.section !== lastSection
          ? `<p class="section-label">${xmlEscape(article.section)}</p>`
          : "";
      lastSection = article.section;
      return `${label}<p class="toc-item"><span class="num">${index + 1}.</span> ${xmlEscape(article.title)}<br/><span class="small">${xmlEscape(article.source)} · ${article.minutes} min</span></p>`;
    })
    .join("\n");

  const cover = `
<div class="mast">
  <p class="kicker">${xmlEscape(edition.editionName)}</p>
  <p class="edition-name">Kindle Letter</p>
  <p class="meta">${xmlEscape(edition.dateLabel)} · No. ${edition.editionNumber}${edition.readerName ? ` · ${xmlEscape(edition.readerName)}` : ""}</p>
  <p class="meta">${edition.articles.length} ${edition.language === "pt" ? "histórias" : "stories"} · ~${totalMinutes} min</p>
</div>
<p>${edition.language === "pt" ? "Poucas histórias, bem escolhidas." : "A few stories, well chosen."}</p>
${edition.weather ? `<p class="meta">${xmlEscape(edition.weather)}</p>` : ""}
${coverList}
`;
  zip.file("OEBPS/cover.xhtml", xhtml(edition.title, cover, edition.language === "pt" ? "pt-BR" : "en"));

  const frontItems = edition.articles
    .map((article, index) => `
<div class="front-item">
  <p class="kicker">${index + 1} · ${xmlEscape(article.section)}</p>
  <h2>${xmlEscape(article.title)}</h2>
  <p class="meta">${xmlEscape(article.source)} · ${article.minutes} min</p>
  <p>${xmlEscape(article.summary)}</p>
</div>`)
    .join("\n");
  const total = edition.articles.reduce((sum, article) => sum + article.minutes, 0);
  const front = `
<div class="mast">
  <p class="kicker">${edition.language === "pt" ? "Primeira página" : "Front page"}</p>
  <p class="edition-name">${edition.language === "pt" ? "Hoje" : "Today"}</p>
  <p class="meta">${edition.articles.length} ${edition.language === "pt" ? "histórias" : "stories"} · ${total} min</p>
</div>
${frontItems}
`;
  zip.file("OEBPS/front.xhtml", xhtml("Front page", front, edition.language === "pt" ? "pt-BR" : "en"));

  const navLis = [
    `<li><a href="cover.xhtml">${edition.language === "pt" ? "Capa" : "Cover"}</a></li>`,
    `<li><a href="front.xhtml">${edition.language === "pt" ? "Primeira página" : "Front page"}</a></li>`,
    ...edition.articles.map(
      (article, index) =>
        `<li><a href="${slug(index)}">${xmlEscape(article.section)} · ${xmlEscape(article.title)}</a></li>`,
    ),
  ].join("\n");

  zip.file(
    "OEBPS/nav.xhtml",
    `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="${edition.language === "pt" ? "pt-BR" : "en"}">
<head><meta charset="utf-8"/><title>Contents</title><link rel="stylesheet" type="text/css" href="styles.css"/></head>
<body>
<nav epub:type="toc" id="toc">
  <h1>${edition.language === "pt" ? "Sumário" : "Contents"}</h1>
  <ol>${navLis}</ol>
</nav>
</body>
</html>`,
  );

  const ncxPoints = [
    `<navPoint id="cover" playOrder="1"><navLabel><text>Cover</text></navLabel><content src="cover.xhtml"/></navPoint>`,
    `<navPoint id="front" playOrder="2"><navLabel><text>Front page</text></navLabel><content src="front.xhtml"/></navPoint>`,
    ...edition.articles.map((article, index) => `<navPoint id="a${index + 1}" playOrder="${index + 3}"><navLabel><text>${xmlEscape(article.title)}</text></navLabel><content src="${slug(index)}"/></navPoint>`),
  ].join("\n");

  zip.file(
    "OEBPS/toc.ncx",
    `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="kindleletter-${edition.editionNumber}"/>
    <meta name="dtb:depth" content="1"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle><text>${xmlEscape(edition.title)}</text></docTitle>
  <navMap>${ncxPoints}</navMap>
</ncx>`,
  );

  const manifestItems = [
    `<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>`,
    `<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>`,
    `<item id="css" href="styles.css" media-type="text/css"/>`,
    `<item id="cover" href="cover.xhtml" media-type="application/xhtml+xml"/>`,
    `<item id="front" href="front.xhtml" media-type="application/xhtml+xml"/>`,
    ...edition.articles.map((_, index) => `<item id="a${index + 1}" href="${slug(index)}" media-type="application/xhtml+xml"/>`),
    ...images.map((image) => `<item id="${image.id}" href="${image.href}" media-type="${image.mime}"/>`),
  ].join("\n    ");

  const spine = [
    `<itemref idref="cover"/>`,
    `<itemref idref="front"/>`,
    ...edition.articles.map((_, index) => `<itemref idref="a${index + 1}"/>`),
  ].join("\n    ");

  zip.file(
    "OEBPS/content.opf",
    `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" unique-identifier="bookid" version="3.0" xml:lang="${edition.language === "pt" ? "pt-BR" : "en"}">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="bookid">kindleletter-${edition.editionNumber}</dc:identifier>
    <dc:title>${xmlEscape(edition.title)}</dc:title>
    <dc:language>${edition.language === "pt" ? "pt-BR" : "en"}</dc:language>
    <dc:creator>Kindle Letter</dc:creator>
    <meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d+Z$/, "Z")}</meta>
  </metadata>
  <manifest>
    ${manifestItems}
  </manifest>
  <spine toc="ncx">
    ${spine}
  </spine>
</package>`,
  );

  const bytes = await zip.generateAsync({
    type: "nodebuffer",
    mimeType: "application/epub+zip",
    compression: "DEFLATE",
    compressionOptions: { level: 9 },
  });
  if (bytes.length > 50 * 1024 * 1024) {
    throw new Error("EPUB exceeds 50 MB");
  }
  return bytes;
}

export function articleMinutes(wordCount: number, fullText: boolean): number {
  return readingMinutes(fullText ? wordCount : Math.min(wordCount, 280));
}
