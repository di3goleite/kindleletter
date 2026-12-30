import Link from "next/link";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";
import { LocaleSwitch } from "@/components/LocaleSwitch";

export default async function HomePage() {
  const locale = await getLocale();
  const copy = t(locale);
  const sample = locale === "pt-BR"
    ? [
        ["1", "O modelo aberto que cabe no laptop", "Simon Willison · 6 min"],
        ["2", "O que o Banco Central sinalizou", "Brazil Journal · 4 min"],
        ["3", "Um ensaio sobre atenção", "The Atlantic · 8 min"],
      ]
    : [
        ["1", "The open model that fits on a laptop", "Simon Willison · 6 min"],
        ["2", "What the central bank just signaled", "Brazil Journal · 4 min"],
        ["3", "An essay on attention", "The Atlantic · 8 min"],
      ];

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-6">
      <header className="flex items-center justify-between gap-4">
        <p className="serif text-xl">Kindle Letter</p>
        <div className="flex items-center gap-4">
          <LocaleSwitch locale={locale} />
          <Link href="/login" className="text-sm font-medium">{copy.signIn}</Link>
        </div>
      </header>

      <section className="mt-10 grid gap-10 md:grid-cols-[1.1fr_0.9fr] md:items-center">
        <div>
          <p className="kicker">kindleletter.com</p>
          <h1 className="mt-3 text-4xl leading-tight md:text-6xl">{copy.promise}</h1>
          <p className="mt-5 max-w-xl text-lg text-[var(--ink-soft)]">
            {locale === "pt-BR"
              ? "Todo dia, um EPUB curto chega no Kindle. Sem feed infinito, sem notificação. Só o que vale o café."
              : "Each morning a short EPUB lands on your Kindle. No infinite feed, no notifications. Just what is worth the coffee."}
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link href="/login" className="btn">{copy.start}</Link>
            <Link href="/login?demo=1" className="btn btn-ghost">
              {locale === "pt-BR" ? "Ver a demo" : "See the demo"}
            </Link>
          </div>
        </div>

        <div className="kindle">
          <div className="masthead bg-[#efe8d8]">
            <p className="kicker">{copy.sample}</p>
            <p className="serif text-3xl">Kindle Letter</p>
            <p className="text-sm">30 Dec 2026 · No. 12</p>
          </div>
          <div className="mt-4 space-y-3 bg-[#efe8d8] p-3">
            {sample.map(([n, title, meta]) => (
              <div key={n} className="border-b border-black/20 pb-2">
                <p className="serif text-lg leading-snug">{n}. {title}</p>
                <p className="text-xs opacity-70">{meta}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-16">
        <h2 className="text-3xl">{copy.pricing}</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="card">
            <p className="kicker">{copy.free}</p>
            <p className="serif mt-2 text-4xl">$0</p>
            <p className="mt-3 text-[var(--ink-soft)]">{copy.freeDesc}</p>
          </div>
          <div className="card">
            <p className="kicker">{copy.pro}</p>
            <p className="serif mt-2 text-4xl">$6<span className="text-lg">/mo</span></p>
            <p className="mt-3 text-[var(--ink-soft)]">{copy.proDesc}</p>
            <p className="mt-3 text-sm">{locale === "pt-BR" ? "Cobramos a curadoria e a formatação, não a entrega." : "You pay for curation and formatting, not delivery."}</p>
          </div>
        </div>
      </section>
      <p className="mt-10 text-sm">
        <a href="/privacy">{copy.privacy}</a>
        {" · "}
        <a href="/terms">{copy.terms}</a>
      </p>
    </main>
  );
}
