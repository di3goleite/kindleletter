const KOBO_DOMAINS = new Set(["cloud.kobo.com", "kobo.com"]);

export function normalizeKoboEmail(input: string): string | null {
  const raw = input.trim().toLowerCase().replace(/\s+/g, "");
  if (!raw) return null;
  const match = /^([a-z0-9._+-]+)@([a-z0-9.-]+)$/.exec(raw);
  if (!match) return null;
  const [, local, domain] = match;
  if (!KOBO_DOMAINS.has(domain)) return null;
  if (local.length < 1 || local.length > 80) return null;
  return `${local}@${domain}`;
}

export const KOBO_DRIVE_FOLDER = "Rakuten Kobo";
export const KOBO_DROPBOX_FOLDER = "/Apps/Rakuten Kobo";
