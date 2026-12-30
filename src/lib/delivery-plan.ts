import {
  defaultChannel,
  formatForTarget,
  isDeliveryChannel,
  isDeviceType,
  type DeliveryChannel,
  type DeviceType,
  type EditionFormat,
} from "./devices";

export type PlannedTarget = {
  deviceType: DeviceType;
  channel: DeliveryChannel;
  email?: string | null;
  format: EditionFormat;
  push: boolean;
};

export function planDelivery(input: {
  deviceType?: string | null;
  kindleEmail?: string | null;
  koboEmail?: string | null;
  koboChannel?: string | null;
  targets?: { deviceType: string; channel: string; email?: string | null; enabled?: boolean }[];
}): PlannedTarget[] {
  const planned: PlannedTarget[] = [];
  const seen = new Set<string>();

  const pushTarget = (deviceType: DeviceType, channel: DeliveryChannel, email?: string | null) => {
    const key = `${deviceType}:${channel}:${email ?? ""}`;
    if (seen.has(key)) return;
    seen.add(key);
    const format = formatForTarget(deviceType, channel);
    const push = channel === "email" || channel === "drive" || channel === "dropbox";
    planned.push({ deviceType, channel, email, format, push });
  };

  for (const target of input.targets ?? []) {
    if (target.enabled === false) continue;
    if (!isDeviceType(target.deviceType)) continue;
    const channel = isDeliveryChannel(target.channel) ? target.channel : defaultChannel(target.deviceType);
    pushTarget(target.deviceType, channel, target.email);
  }

  if (planned.length === 0) {
    const deviceType = isDeviceType(input.deviceType) ? input.deviceType : "kindle";
    if (deviceType === "kindle" && input.kindleEmail) {
      pushTarget("kindle", "email", input.kindleEmail);
    } else if (deviceType === "kobo") {
      const channel = isDeliveryChannel(input.koboChannel) ? input.koboChannel : "email";
      pushTarget("kobo", channel, input.koboEmail);
    } else if (deviceType === "xteink" || deviceType === "other") {
      pushTarget(deviceType, "opds");
    } else if (input.kindleEmail) {
      pushTarget("kindle", "email", input.kindleEmail);
    }
  }

  return planned;
}

export function kepubSafeFor(deviceType: DeviceType): boolean {
  return deviceType === "kobo";
}
