import { and, eq } from "drizzle-orm";
import { db } from "./db";
import { cloudAccounts, deviceTargets, users, type DeviceTarget, type User } from "./db/schema";
import { defaultChannel, defaultLayout, isDeviceType, type DeliveryChannel, type DeviceType } from "./devices";
import { newId } from "./ids";
import { newOpdsToken } from "./opds-token";

export async function ensureOpdsToken(user: User): Promise<string> {
  if (user.opdsToken) return user.opdsToken;
  const token = newOpdsToken();
  await db.update(users).set({ opdsToken: token }).where(eq(users.id, user.id));
  user.opdsToken = token;
  return token;
}

export async function rotateOpdsToken(userId: string): Promise<string> {
  const token = newOpdsToken();
  await db.update(users).set({ opdsToken: token }).where(eq(users.id, userId));
  return token;
}

export async function listTargets(userId: string): Promise<DeviceTarget[]> {
  return db.select().from(deviceTargets).where(eq(deviceTargets.userId, userId));
}

export async function ensureDefaultTarget(user: User): Promise<DeviceTarget[]> {
  const existing = await listTargets(user.id);
  if (existing.length > 0) return existing;
  const deviceType: DeviceType = isDeviceType(user.deviceType) ? user.deviceType : "kindle";
  const channel = defaultChannel(deviceType);
  const email = deviceType === "kobo" ? user.koboEmail : user.kindleEmail;
  const [created] = await db
    .insert(deviceTargets)
    .values({
      id: newId(),
      userId: user.id,
      deviceType,
      label: deviceType,
      email: email ?? null,
      channel: deviceType === "kobo" ? user.koboChannel || channel : channel,
      enabled: true,
    })
    .returning();
  return created ? [created] : [];
}

export async function upsertPrimaryTarget(
  user: User,
  input: {
    deviceType: DeviceType;
    email?: string | null;
    channel?: DeliveryChannel;
    layoutPreset?: string;
  },
): Promise<void> {
  const channel = input.channel ?? defaultChannel(input.deviceType);
  const layout = input.layoutPreset ?? (input.deviceType === "xteink" ? defaultLayout("xteink") : user.layoutPreset);
  await db
    .update(users)
    .set({
      deviceType: input.deviceType,
      layoutPreset: layout,
      kindleEmail: input.deviceType === "kindle" ? input.email ?? user.kindleEmail : user.kindleEmail,
      koboEmail: input.deviceType === "kobo" ? input.email ?? user.koboEmail : user.koboEmail,
      koboChannel: input.deviceType === "kobo" ? channel : user.koboChannel,
    })
    .where(eq(users.id, user.id));

  const targets = await listTargets(user.id);
  const primary = targets.find((target) => target.deviceType === input.deviceType);
  if (primary) {
    await db
      .update(deviceTargets)
      .set({
        email: input.email ?? primary.email,
        channel,
        enabled: true,
      })
      .where(eq(deviceTargets.id, primary.id));
    return;
  }
  await db.insert(deviceTargets).values({
    id: newId(),
    userId: user.id,
    deviceType: input.deviceType,
    label: input.deviceType,
    email: input.email ?? null,
    channel,
    enabled: true,
  });
}

export async function addTarget(
  userId: string,
  input: { deviceType: DeviceType; email?: string | null; channel?: DeliveryChannel; label?: string },
): Promise<DeviceTarget> {
  const [created] = await db
    .insert(deviceTargets)
    .values({
      id: newId(),
      userId,
      deviceType: input.deviceType,
      label: input.label || input.deviceType,
      email: input.email ?? null,
      channel: input.channel ?? defaultChannel(input.deviceType),
      enabled: true,
    })
    .returning();
  return created;
}

export async function removeTarget(userId: string, targetId: string): Promise<void> {
  await db.delete(deviceTargets).where(and(eq(deviceTargets.id, targetId), eq(deviceTargets.userId, userId)));
}

export async function getCloudAccount(userId: string, provider: "google_drive" | "dropbox") {
  const [row] = await db
    .select()
    .from(cloudAccounts)
    .where(and(eq(cloudAccounts.userId, userId), eq(cloudAccounts.provider, provider)));
  return row ?? null;
}

export async function saveCloudAccount(input: {
  userId: string;
  provider: "google_drive" | "dropbox";
  accessToken?: string | null;
  refreshToken?: string | null;
  expiresAt?: Date | null;
  folderPath?: string | null;
  mock?: boolean;
}) {
  const existing = await getCloudAccount(input.userId, input.provider);
  if (existing) {
    await db
      .update(cloudAccounts)
      .set({
        accessToken: input.accessToken ?? existing.accessToken,
        refreshToken: input.refreshToken ?? existing.refreshToken,
        expiresAt: input.expiresAt ?? existing.expiresAt,
        folderPath: input.folderPath ?? existing.folderPath,
        mock: input.mock ?? existing.mock,
      })
      .where(eq(cloudAccounts.id, existing.id));
    return;
  }
  await db.insert(cloudAccounts).values({
    id: newId(),
    userId: input.userId,
    provider: input.provider,
    accessToken: input.accessToken ?? null,
    refreshToken: input.refreshToken ?? null,
    expiresAt: input.expiresAt ?? null,
    folderPath: input.folderPath ?? null,
    mock: input.mock ?? false,
  });
}
