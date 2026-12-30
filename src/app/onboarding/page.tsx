import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { env } from "@/lib/env";
import { getLocale } from "@/lib/locale";
import { ensureOpdsToken } from "@/lib/targets";
import { OnboardingWizard } from "./OnboardingWizard";

export default async function OnboardingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  await ensureOpdsToken(user);
  const locale = await getLocale();
  return <OnboardingWizard user={user} locale={user.locale === "pt-BR" ? "pt-BR" : locale} appUrl={env.appUrl} />;
}
