import { getLocale } from "@/lib/locale";

export default async function PrivacyPage() {
  const locale = await getLocale();
  const pt = locale === "pt-BR";
  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <h1 className="text-4xl">{pt ? "Privacidade" : "Privacy"}</h1>
      <div className="mt-5 space-y-3 text-[var(--ink-soft)]">
        <p>{pt ? "Guardamos e-mail, interesses, fontes, endereços do leitor, o link OPDS privado e o histórico de edições para montar o seu jornal." : "We store email, interests, sources, reader addresses, the private OPDS link, and edition history to build your paper."}</p>
        <p>{pt ? "Não vendemos dados. Você pode apagar a conta e os dados em Ajustes. Base legal: execução do serviço e consentimento, conforme LGPD e GDPR." : "We do not sell data. You can delete the account and data in Settings. Legal basis: service performance and consent, under LGPD and GDPR."}</p>
        <p>{pt ? "Conteúdo de fontes que você adiciona é processado em seu nome. Histórias descobertas entram como resumo e link." : "Content from sources you add is processed on your behalf. Discovered stories appear as a summary and a link."}</p>
      </div>
    </main>
  );
}
