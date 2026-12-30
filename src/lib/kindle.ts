const KINDLE_DOMAINS = new Set(["kindle.com", "free.kindle.com"]);

export const AMAZON_STORES = [
  { id: "com", label: "amazon.com", host: "www.amazon.com" },
  { id: "com.br", label: "amazon.com.br", host: "www.amazon.com.br" },
  { id: "co.uk", label: "amazon.co.uk", host: "www.amazon.co.uk" },
  { id: "de", label: "amazon.de", host: "www.amazon.de" },
  { id: "fr", label: "amazon.fr", host: "www.amazon.fr" },
  { id: "es", label: "amazon.es", host: "www.amazon.es" },
  { id: "it", label: "amazon.it", host: "www.amazon.it" },
  { id: "ca", label: "amazon.ca", host: "www.amazon.ca" },
  { id: "com.au", label: "amazon.com.au", host: "www.amazon.com.au" },
  { id: "co.jp", label: "amazon.co.jp", host: "www.amazon.co.jp" },
  { id: "in", label: "amazon.in", host: "www.amazon.in" },
  { id: "com.mx", label: "amazon.com.mx", host: "www.amazon.com.mx" },
] as const;

export type AmazonStoreId = (typeof AMAZON_STORES)[number]["id"];

export function normalizeKindleEmail(input: string): string | null {
  const raw = input.trim().toLowerCase().replace(/\s+/g, "");
  if (!raw) return null;
  const withDomain = raw.includes("@") ? raw : `${raw}@kindle.com`;
  const match = /^([a-z0-9._+-]+)@([a-z0-9.-]+)$/.exec(withDomain);
  if (!match) return null;
  const [, local, domain] = match;
  if (!KINDLE_DOMAINS.has(domain)) return null;
  if (local.length < 1 || local.length > 64) return null;
  return `${local}@${domain}`;
}

export function amazonDocsUrl(store: string): string {
  const found = AMAZON_STORES.find((item) => item.id === store) ?? AMAZON_STORES[0];
  return `https://${found.host}/hz/mycd/myx#/home/content/pdocs/list`;
}

export function senderAddress(userId: string, domain: string): string {
  return `u-${userId}@${domain}`;
}

export function inboundAddress(userId: string, domain: string): string {
  return `in-${userId}@${domain}`;
}
