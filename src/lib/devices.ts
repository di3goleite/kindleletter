export const DEVICE_TYPES = ["kindle", "kobo", "xteink", "other"] as const;
export type DeviceType = (typeof DEVICE_TYPES)[number];

export const LAYOUT_PRESETS = ["standard", "pocket"] as const;
export type LayoutPreset = (typeof LAYOUT_PRESETS)[number];

export const DELIVERY_CHANNELS = ["email", "drive", "dropbox", "opds", "download"] as const;
export type DeliveryChannel = (typeof DELIVERY_CHANNELS)[number];

export const EDITION_FORMATS = ["epub", "kepub"] as const;
export type EditionFormat = (typeof EDITION_FORMATS)[number];

export function isDeviceType(value: unknown): value is DeviceType {
  return typeof value === "string" && (DEVICE_TYPES as readonly string[]).includes(value);
}

export function isLayoutPreset(value: unknown): value is LayoutPreset {
  return typeof value === "string" && (LAYOUT_PRESETS as readonly string[]).includes(value);
}

export function isDeliveryChannel(value: unknown): value is DeliveryChannel {
  return typeof value === "string" && (DELIVERY_CHANNELS as readonly string[]).includes(value);
}

export function defaultChannel(deviceType: DeviceType): DeliveryChannel {
  if (deviceType === "kindle" || deviceType === "kobo") return "email";
  if (deviceType === "xteink" || deviceType === "other") return "opds";
  return "download";
}

export function defaultLayout(deviceType: DeviceType): LayoutPreset {
  return deviceType === "xteink" ? "pocket" : "standard";
}

export function formatForTarget(deviceType: DeviceType, channel: DeliveryChannel): EditionFormat {
  if (deviceType === "kobo" && (channel === "drive" || channel === "dropbox" || channel === "download")) {
    return "kepub";
  }
  return "epub";
}

export function kepubAllowed(deviceType: DeviceType): boolean {
  return deviceType === "kobo";
}
