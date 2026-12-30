import { lookup } from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import { isIP } from "node:net";

const BLOCKED_HOSTS = new Set(["localhost", "metadata.google.internal"]);
const MAX_BODY_BYTES = 8_000_000;

export function normalizeIp(ip: string): string {
  const value = ip.trim().toLowerCase().replace(/^\[|\]$/g, "");
  const mapped = value.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return mapped[1];
  const mappedHex = value.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (mappedHex) {
    const hi = Number.parseInt(mappedHex[1], 16);
    const lo = Number.parseInt(mappedHex[2], 16);
    return `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
  }
  return value;
}

export function isPrivateIp(ip: string): boolean {
  const value = normalizeIp(ip);
  if (value === "127.0.0.1" || value === "::1" || value === "0.0.0.0" || value === "::") return true;
  if (value.startsWith("10.") || value.startsWith("192.168.") || value.startsWith("169.254.") || value.startsWith("127.")) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(value)) return true;
  if (value.startsWith("100.64.") || value.startsWith("192.0.0.")) return true;
  if (value.startsWith("fc") || value.startsWith("fd") || value.startsWith("fe80") || value.startsWith("ff")) return true;
  return false;
}

type ResolvedTarget = {
  url: URL;
  address: string;
  family: number;
};

export async function assertPublicHttpUrl(raw: string): Promise<URL> {
  return (await resolvePublicTarget(raw)).url;
}

async function resolvePublicTarget(raw: string): Promise<ResolvedTarget> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Invalid URL");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Only http(s) URLs are allowed");
  }
  if (url.username || url.password) {
    throw new Error("Blocked URL");
  }
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (BLOCKED_HOSTS.has(host) || host.endsWith(".local") || host.endsWith(".internal") || host.endsWith(".localhost")) {
    throw new Error("Blocked host");
  }
  if (isIP(host)) {
    if (isPrivateIp(host)) throw new Error("Blocked address");
    return { url, address: normalizeIp(host), family: isIP(normalizeIp(host)) || isIP(host) };
  }
  const records = await lookup(host, { all: true, verbatim: true });
  if (records.length === 0) throw new Error("Blocked address");
  if (records.some((record) => isPrivateIp(record.address))) {
    throw new Error("Blocked address");
  }
  const chosen = records[0];
  return { url, address: chosen.address, family: chosen.family };
}

async function readLimited(stream: NodeJS.ReadableStream, limit: number): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of stream) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buf.length;
    if (size > limit) {
      throw new Error("Response too large");
    }
    chunks.push(buf);
  }
  return Buffer.concat(chunks);
}

function pinnedRequest(target: ResolvedTarget, init: RequestInit | undefined, timeoutMs: number): Promise<Response> {
  const lib = target.url.protocol === "https:" ? https : http;
  const headers: Record<string, string> = {
    host: target.url.host,
    "user-agent": "KindleLetter/1.0 (+https://kindleletter.com; personal newspaper)",
    accept: "text/html,application/xhtml+xml,application/xml,application/rss+xml,application/atom+xml;q=0.9,*/*;q=0.8",
  };
  const extra = init?.headers;
  if (extra && !(extra instanceof Headers) && !Array.isArray(extra)) {
    for (const [key, value] of Object.entries(extra)) {
      if (typeof value === "string") headers[key] = value;
    }
  }
  return new Promise((resolve, reject) => {
    const req = lib.request(
      {
        protocol: target.url.protocol,
        hostname: target.url.hostname,
        servername: target.url.hostname,
        port: target.url.port || (target.url.protocol === "https:" ? 443 : 80),
        path: `${target.url.pathname}${target.url.search}`,
        method: init?.method || "GET",
        headers,
        lookup: (_hostname, options, callback) => {
          if (options && typeof options === "object" && "all" in options && options.all) {
            callback(null, [{ address: target.address, family: target.family }]);
            return;
          }
          callback(null, target.address, target.family);
        },
      },
      (res) => {
        readLimited(res, MAX_BODY_BYTES)
          .then((body) => {
            const responseHeaders = new Headers();
            for (const [key, value] of Object.entries(res.headers)) {
              if (typeof value === "string") responseHeaders.set(key, value);
              else if (Array.isArray(value)) responseHeaders.set(key, value.join(", "));
            }
            resolve(
              new Response(new Uint8Array(body), {
                status: res.statusCode || 502,
                headers: responseHeaders,
              }),
            );
          })
          .catch(reject);
      },
    );
    const timer = setTimeout(() => {
      req.destroy(new Error("Request timed out"));
    }, timeoutMs);
    req.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    req.on("close", () => clearTimeout(timer));
    if (init?.signal) {
      if (init.signal.aborted) req.destroy(new Error("Aborted"));
      init.signal.addEventListener("abort", () => req.destroy(new Error("Aborted")), { once: true });
    }
    req.end();
  });
}

export async function safeFetch(raw: string, init?: RequestInit & { timeoutMs?: number }): Promise<Response> {
  const timeoutMs = init?.timeoutMs ?? 12000;
  let current = raw;
  for (let hop = 0; hop < 5; hop += 1) {
    const target = await resolvePublicTarget(current);
    const response = await pinnedRequest(target, init, timeoutMs);
    if (response.status < 300 || response.status >= 400) return response;
    const location = response.headers.get("location");
    if (!location) return response;
    current = new URL(location, target.url).toString();
  }
  throw new Error("Too many redirects");
}
