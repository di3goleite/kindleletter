import { describe, expect, it } from "vitest";
import { planDelivery, kepubSafeFor } from "../src/lib/delivery-plan";
import { formatForTarget } from "../src/lib/devices";
import { normalizeKoboEmail } from "../src/lib/kobo";
import { cloudFolder, cloudMockMode } from "../src/lib/cloud";

describe("multi-device delivery routing", () => {
  it("routes Kindle email as EPUB and never as KEPUB", () => {
    const plan = planDelivery({
      deviceType: "kindle",
      kindleEmail: "reader@kindle.com",
    });
    expect(plan).toEqual([
      expect.objectContaining({ deviceType: "kindle", channel: "email", format: "epub", push: true }),
    ]);
    expect(kepubSafeFor("kindle")).toBe(false);
    expect(formatForTarget("kindle", "email")).toBe("epub");
  });

  it("routes Kobo email as EPUB and Drive/Dropbox as KEPUB", () => {
    expect(normalizeKoboEmail("Ada-12@cloud.kobo.com")).toBe("ada-12@cloud.kobo.com");
    const email = planDelivery({ deviceType: "kobo", koboEmail: "ada-12@cloud.kobo.com", koboChannel: "email" });
    expect(email[0]).toMatchObject({ channel: "email", format: "epub" });
    const drive = planDelivery({
      targets: [{ deviceType: "kobo", channel: "drive", enabled: true }],
    });
    expect(drive[0]).toMatchObject({ channel: "drive", format: "kepub", push: true });
    expect(formatForTarget("kobo", "dropbox")).toBe("kepub");
    expect(cloudFolder("google_drive")).toBe("Rakuten Kobo");
    expect(cloudFolder("dropbox")).toBe("/Apps/Rakuten Kobo");
  });

  it("treats Xteink and open readers as OPDS pull, with mock cloud when keys are missing", () => {
    const plan = planDelivery({ deviceType: "xteink" });
    expect(plan[0]).toMatchObject({ deviceType: "xteink", channel: "opds", format: "epub", push: false });
    expect(kepubSafeFor("xteink")).toBe(false);
    expect(cloudMockMode("google_drive")).toBe(true);
    expect(cloudMockMode("dropbox")).toBe(true);
  });
});
