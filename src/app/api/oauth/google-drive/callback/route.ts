import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { env } from "@/lib/env";
import { saveCloudAccount } from "@/lib/targets";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const code = new URL(request.url).searchParams.get("code");
  if (!code) redirect("/app/settings?cloud=drive-error");
  const body = new URLSearchParams({
    code,
    client_id: env.googleDriveClientId,
    client_secret: env.googleDriveClientSecret,
    redirect_uri: `${env.appUrl}/api/oauth/google-drive/callback`,
    grant_type: "authorization_code",
  });
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!response.ok) redirect("/app/settings?cloud=drive-error");
  const tokens = (await response.json()) as { access_token?: string; refresh_token?: string; expires_in?: number };
  await saveCloudAccount({
    userId: user.id,
    provider: "google_drive",
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    expiresAt: tokens.expires_in ? new Date(Date.now() + tokens.expires_in * 1000) : null,
    folderPath: "Rakuten Kobo",
    mock: false,
  });
  redirect("/app/settings?cloud=drive");
}
