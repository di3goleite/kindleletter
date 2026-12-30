import { getCurrentUser } from "@/lib/auth";
import { defaultChannel, isDeliveryChannel, isDeviceType } from "@/lib/devices";
import { normalizeKindleEmail } from "@/lib/kindle";
import { normalizeKoboEmail } from "@/lib/kobo";
import { addTarget, listTargets, removeTarget } from "@/lib/targets";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const targets = await listTargets(user.id);
  return Response.json({ targets });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await request.json()) as Record<string, unknown>;
  if (!isDeviceType(body.deviceType)) return Response.json({ error: "Unknown device" }, { status: 400 });
  const channel = isDeliveryChannel(body.channel) ? body.channel : defaultChannel(body.deviceType);
  let email: string | null = null;
  if (typeof body.email === "string" && body.email.trim()) {
    email = body.deviceType === "kobo" ? normalizeKoboEmail(body.email) : normalizeKindleEmail(body.email);
    if (!email) return Response.json({ error: "Invalid address" }, { status: 400 });
  }
  const target = await addTarget(user.id, {
    deviceType: body.deviceType,
    email,
    channel,
    label: typeof body.label === "string" ? body.label : body.deviceType,
  });
  return Response.json({ ok: true, target });
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await request.json()) as { id?: string };
  if (!body.id) return Response.json({ error: "Missing id" }, { status: 400 });
  await removeTarget(user.id, body.id);
  return Response.json({ ok: true });
}
