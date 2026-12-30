import { describe, expect, it } from "vitest";
import { isPrivateIp, normalizeIp } from "../src/lib/ssrf";

describe("ssrf address checks", () => {
  it("treats IPv4-mapped IPv6 loopback and metadata addresses as private", () => {
    expect(normalizeIp("::ffff:127.0.0.1")).toBe("127.0.0.1");
    expect(isPrivateIp("::ffff:127.0.0.1")).toBe(true);
    expect(isPrivateIp("::ffff:169.254.169.254")).toBe(true);
    expect(isPrivateIp("::ffff:7f00:1")).toBe(true);
  });

  it("allows a public address", () => {
    expect(isPrivateIp("1.1.1.1")).toBe(false);
    expect(isPrivateIp("::ffff:1.1.1.1")).toBe(false);
  });
});
