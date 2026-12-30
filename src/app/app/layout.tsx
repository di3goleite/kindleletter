import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { t } from "@/lib/i18n";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.onboardedAt) redirect("/onboarding");
  const copy = t(user.locale === "pt-BR" ? "pt-BR" : "en");
  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-5">
      <header className="flex items-center justify-between gap-3">
        <Link href="/app" className="serif text-xl">Kindle Letter</Link>
        <nav className="flex gap-3 text-sm">
          <Link href="/app">{copy.dashboard}</Link>
          <Link href="/app/archive">{copy.archive}</Link>
          <Link href="/app/settings">{copy.settings}</Link>
        </nav>
      </header>
      <div className="mt-6">{children}</div>
    </div>
  );
}
