import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { cloudMockMode, googleDriveAuthUrl } from "@/lib/cloud";
import { saveCloudAccount } from "@/lib/targets";
import { randomToken } from "@/lib/crypto";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (cloudMockMode("google_drive")) {
    await saveCloudAccount({
      userId: user.id,
      provider: "google_drive",
      mock: true,
      folderPath: "Rakuten Kobo",
    });
    redirect("/app/settings?cloud=drive-mock");
  }
  redirect(googleDriveAuthUrl(randomToken(12)));
}
