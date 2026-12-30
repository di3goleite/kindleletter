import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { cloudMockMode, dropboxAuthUrl } from "@/lib/cloud";
import { saveCloudAccount } from "@/lib/targets";
import { randomToken } from "@/lib/crypto";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (cloudMockMode("dropbox")) {
    await saveCloudAccount({
      userId: user.id,
      provider: "dropbox",
      mock: true,
      folderPath: "/Apps/Rakuten Kobo",
    });
    redirect("/app/settings?cloud=dropbox-mock");
  }
  redirect(dropboxAuthUrl(randomToken(12)));
}
