import { describe, expect, it } from "vitest";
import { buildOpdsAtom, buildOpdsJson } from "../src/lib/opds";
import { newOpdsToken, opdsCatalogUrl, parseEditionFile, tokensMatch } from "../src/lib/opds-token";

const catalog = {
  appUrl: "https://kindleletter.com",
  token: "tok_abc1234567890",
  editions: [
    {
      id: "edition1",
      title: "Kindle Letter - 30 Dec 2026",
      updated: new Date("2026-12-30T09:00:00Z"),
      editionNumber: 4,
      language: "en",
    },
  ],
};

describe("OPDS feeds", () => {
  it("builds an OPDS 1.2 Atom acquisition feed with token download links", () => {
    const xml = buildOpdsAtom(catalog);
    expect(xml).toContain("<feed");
    expect(xml).toContain("application/atom+xml;profile=opds-catalog");
    expect(xml).toContain("/opds/tok_abc1234567890/editions/edition1.epub");
    expect(xml).toContain("http://opds-spec.org/acquisition");
    expect(xml).not.toContain("Basic");
  });

  it("builds an OPDS 2.0 JSON catalog", () => {
    const json = buildOpdsJson(catalog);
    expect(json.metadata).toMatchObject({ title: "Kindle Letter" });
    const publications = json.publications as { links: { href: string }[] }[];
    expect(publications).toHaveLength(1);
    expect(publications[0]?.links[0]?.href).toContain("/opds/tok_abc1234567890/editions/edition1.epub");
  });

  it("includes KEPUB links only when asked", () => {
    const xml = buildOpdsAtom({ ...catalog, includeKepub: true });
    expect(xml).toContain("edition1.kepub.epub");
    const plain = buildOpdsAtom(catalog);
    expect(plain).not.toContain("kepub.epub");
  });
});

describe("OPDS tokens", () => {
  it("accepts the current token and rejects a rotated one", () => {
    const first = newOpdsToken();
    const second = newOpdsToken();
    expect(tokensMatch(first, first)).toBe(true);
    expect(tokensMatch(first, second)).toBe(false);
    expect(tokensMatch(first, "")).toBe(false);
    expect(opdsCatalogUrl("https://kindleletter.com", first)).toBe(`https://kindleletter.com/opds/${first}`);
  });

  it("parses edition download filenames", () => {
    expect(parseEditionFile("abc.epub")).toEqual({ editionId: "abc", format: "epub" });
    expect(parseEditionFile("abc.kepub.epub")).toEqual({ editionId: "abc", format: "kepub" });
    expect(parseEditionFile("abc.pdf")).toBeNull();
  });
});
