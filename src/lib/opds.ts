import { opdsAtomUrl, opdsCatalogUrl, opdsEditionUrl, opdsV2Url } from "./opds-token";

export type OpdsEdition = {
  id: string;
  title: string;
  updated: Date;
  editionNumber: number;
  language?: string;
};

export type OpdsCatalogInput = {
  appUrl: string;
  token: string;
  title?: string;
  updated?: Date;
  editions: OpdsEdition[];
  includeKepub?: boolean;
};

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function iso(date: Date): string {
  return date.toISOString().replace(/\.\d+Z$/, "Z");
}

export function buildOpdsAtom(input: OpdsCatalogInput): string {
  const title = input.title ?? "Kindle Letter";
  const updated = iso(input.updated ?? input.editions[0]?.updated ?? new Date());
  const self = opdsCatalogUrl(input.appUrl, input.token);
  const atom = opdsAtomUrl(input.appUrl, input.token);
  const entries = input.editions
    .map((edition) => {
      const epub = opdsEditionUrl(input.appUrl, input.token, edition.id, "epub");
      const kepub = opdsEditionUrl(input.appUrl, input.token, edition.id, "kepub");
      const kepubLink = input.includeKepub
        ? `\n    <link rel="http://opds-spec.org/acquisition" href="${xmlEscape(kepub)}" type="application/epub+zip" title="KEPUB"/>`
        : "";
      return `  <entry>
    <title>${xmlEscape(edition.title)}</title>
    <id>urn:kindleletter:edition:${xmlEscape(edition.id)}</id>
    <updated>${iso(edition.updated)}</updated>
    <author><name>Kindle Letter</name></author>
    <dc:language>${xmlEscape(edition.language || "en")}</dc:language>
    <summary>Morning edition No. ${edition.editionNumber}</summary>
    <link rel="http://opds-spec.org/acquisition" href="${xmlEscape(epub)}" type="application/epub+zip" title="EPUB"/>${kepubLink}
  </entry>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom"
      xmlns:dc="http://purl.org/dc/terms/"
      xmlns:opds="http://opds-spec.org/2010/catalog">
  <id>urn:kindleletter:catalog:${xmlEscape(input.token.slice(0, 8))}</id>
  <title>${xmlEscape(title)}</title>
  <updated>${updated}</updated>
  <author><name>Kindle Letter</name></author>
  <link rel="self" href="${xmlEscape(self)}" type="application/atom+xml;profile=opds-catalog;kind=acquisition"/>
  <link rel="start" href="${xmlEscape(atom)}" type="application/atom+xml;profile=opds-catalog;kind=acquisition"/>
${entries}
</feed>
`;
}

export function buildOpdsJson(input: OpdsCatalogInput): Record<string, unknown> {
  const title = input.title ?? "Kindle Letter";
  const self = opdsV2Url(input.appUrl, input.token);
  return {
    metadata: {
      title,
      subtitle: "A calm morning paper",
    },
    links: [
      { rel: "self", href: self, type: "application/opds+json" },
      { rel: "start", href: opdsCatalogUrl(input.appUrl, input.token), type: "application/atom+xml;profile=opds-catalog;kind=acquisition" },
    ],
    publications: input.editions.map((edition) => {
      const links = [
        {
          rel: "http://opds-spec.org/acquisition",
          href: opdsEditionUrl(input.appUrl, input.token, edition.id, "epub"),
          type: "application/epub+zip",
          title: "EPUB",
        },
      ];
      if (input.includeKepub) {
        links.push({
          rel: "http://opds-spec.org/acquisition",
          href: opdsEditionUrl(input.appUrl, input.token, edition.id, "kepub"),
          type: "application/epub+zip",
          title: "KEPUB",
        });
      }
      return {
        metadata: {
          "@type": "http://schema.org/Book",
          title: edition.title,
          identifier: `urn:kindleletter:edition:${edition.id}`,
          language: edition.language || "en",
          modified: iso(edition.updated),
          author: "Kindle Letter",
        },
        links,
      };
    }),
  };
}

export const OPDS_ATOM_TYPE = "application/atom+xml;profile=opds-catalog;kind=acquisition";
export const OPDS_JSON_TYPE = "application/opds+json";
