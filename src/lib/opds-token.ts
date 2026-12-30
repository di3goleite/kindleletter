import { randomToken } from "./crypto";

export function newOpdsToken(): string {
  return randomToken(24);
}

export function opdsCatalogUrl(appUrl: string, token: string): string {
  return `${appUrl.replace(/\/$/, "")}/opds/${token}`;
}

export function opdsAtomUrl(appUrl: string, token: string): string {
  return `${opdsCatalogUrl(appUrl, token)}/atom.xml`;
}

export function opdsV2Url(appUrl: string, token: string): string {
  return `${opdsCatalogUrl(appUrl, token)}/v2`;
}

export function opdsEditionUrl(appUrl: string, token: string, editionId: string, format: "epub" | "kepub"): string {
  const suffix = format === "kepub" ? "kepub.epub" : "epub";
  return `${opdsCatalogUrl(appUrl, token)}/editions/${editionId}.${suffix}`;
}

export function parseEditionFile(file: string): { editionId: string; format: "epub" | "kepub" } | null {
  if (file.endsWith(".kepub.epub")) {
    const editionId = file.slice(0, -".kepub.epub".length);
    return editionId ? { editionId, format: "kepub" } : null;
  }
  if (file.endsWith(".epub")) {
    const editionId = file.slice(0, -".epub".length);
    return editionId ? { editionId, format: "epub" } : null;
  }
  return null;
}

export function tokensMatch(stored: string | null | undefined, presented: string): boolean {
  if (!stored || !presented) return false;
  if (stored.length !== presented.length) return false;
  let diff = 0;
  for (let i = 0; i < stored.length; i += 1) {
    diff |= stored.charCodeAt(i) ^ presented.charCodeAt(i);
  }
  return diff === 0;
}
