import { LandingExperience } from "@/components/landing/LandingExperience";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";

export default async function HomePage() {
  const locale = await getLocale();
  const copy = t(locale);
  return <LandingExperience locale={locale} startLabel={copy.start} signInLabel={copy.signIn} />;
}
