import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const BLOCKED_HOSTS = new Set(["localhost", "metadata.google.internal"]);

function isPrivateIp(ip: string): boolean {
  if (ip === "127.0.0.1" || ip === "::1" || ip === "0.0.0.0") return true;
  if (ip.startsWith("10.") || ip.startsWith("192.168.") || ip.startsWith("169.254.")) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)) return true;
  if (ip.startsWith("fc") || ip.startsWith("fd") || ip.startsWith("fe80")) return true;
  return false;
}

export async function assertPublicHttpUrl(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Invalid URL");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Only http(s) URLs are allowed");
  }
  const host = url.hostname.toLowerCase();
  if (BLOCKED_HOSTS.has(host) || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new Error("Blocked host");
  }
  if (isIP(host) && isPrivateIp(host)) {
    throw new Error("Blocked address");
  }
  const records = await lookup(host, { all: true });
  if (records.some((record) => isPrivateIp(record.address))) {
    throw new Error("Blocked address");
  }
  return url;
}

export async function safeFetch(raw: string, init?: RequestInit & { timeoutMs?: number }): Promise<Response> {
  const timeoutMs = init?.timeoutMs ?? 12000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let current = raw;
    for (let hop = 0; hop < 5; hop += 1) {
      const url = await assertPublicHttpUrl(current);
      const response = await fetch(url, {
        ...init,
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "user-agent": "KindleLetter/1.0 (+https://kindleletter.com; personal newspaper)",
          accept: "text/html,application/xhtml+xml,application/xml,application/rss+xml,application/atom+xml;q=0.9,*/*;q=0.8",
          ...(init?.headers ?? {}),
        },
      });
      if (response.status < 300 || response.status >= 400) return response;
      const location = response.headers.get("location");
      if (!location) return response;
      current = new URL(location, url).toString();
    }
    throw new Error("Too many redirects");
  } finally {
    clearTimeout(timer);
  }
}
