import { describe, expect, it } from "vitest";
import { normalizeKindleEmail } from "../src/lib/kindle";

describe("kindle email", () => {
  it("accepts the local part and fills @kindle.com", () => {
    expect(normalizeKindleEmail("diego")).toBe("diego@kindle.com");
    expect(normalizeKindleEmail("diego@kindle.com")).toBe("diego@kindle.com");
    expect(normalizeKindleEmail("diego@gmail.com")).toBeNull();
  });
});
