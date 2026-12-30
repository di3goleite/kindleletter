import { LoginForm } from "./LoginForm";
import { getLocale } from "@/lib/locale";
import { env } from "@/lib/env";
import { t } from "@/lib/i18n";
import Link from "next/link";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ demo?: string }>;
}) {
  const locale = await getLocale();
  const copy = t(locale);
  const params = await searchParams;
  return (
    <main className="mx-auto flex min-h-[80vh] w-full max-w-md flex-col justify-center px-5 py-10">
      <Link href="/" className="serif text-xl">Kindle Letter</Link>
      <h1 className="mt-6 text-4xl">{copy.signIn}</h1>
      <p className="mt-2 text-[var(--ink-soft)]">
        {locale === "pt-BR" ? "Sem senha. Um link no e-mail e pronto." : "No password. A link in your email is enough."}
      </p>
      <LoginForm locale={locale} demo={env.demoMode && params.demo === "1"} copy={{ email: copy.email, sendLink: copy.sendLink, checkEmail: copy.checkEmail, demoLink: copy.demoLink }} />
    </main>
  );
}
