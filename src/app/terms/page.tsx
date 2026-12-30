import { getLocale } from "@/lib/locale";

export default async function TermsPage() {
  const locale = await getLocale();
  const pt = locale === "pt-BR";
  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <h1 className="text-4xl">{pt ? "Termos" : "Terms"}</h1>
      <div className="mt-5 space-y-3 text-[var(--ink-soft)]">
        <p>{pt ? "Kindle Letter monta e formata um jornal pessoal com o conteúdo que você pediu. O envio ao Kindle usa o e-mail Send to Kindle da Amazon, e só acontece se você aprovar o remetente." : "Kindle Letter builds and formats a personal paper from the content you asked for. Kindle delivery uses Amazon Send to Kindle email, and only happens if you approve the sender."}</p>
        <p>{pt ? "Não somos afiliados à Amazon. Kindle é marca da Amazon. O plano pago cobre curadoria e formatação." : "We are not affiliated with Amazon. Kindle is an Amazon trademark. Paid plans cover curation and formatting."}</p>
        <p>{pt ? "Não contornamos paywalls. Se um texto não puder ser extraído, enviamos resumo e link." : "We do not bypass paywalls. If a piece cannot be extracted, we send a summary and a link."}</p>
      </div>
    </main>
  );
}
