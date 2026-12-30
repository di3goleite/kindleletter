"use client";

import { useMemo, useState } from "react";
import { AMAZON_STORES, amazonDocsUrl, senderAddress } from "@/lib/kindle";
import { STARTER_EDITIONS, TOPICS } from "@/lib/catalog";
import { CopyButton } from "@/components/CopyButton";
import type { User } from "@/lib/db/schema";

const STEPS = ["interests", "sources", "kindle", "schedule", "done"] as const;

export function OnboardingWizard({ user, locale }: { user: User; locale: "en" | "pt-BR" }) {
  const pt = locale === "pt-BR";
  const [step, setStep] = useState<(typeof STEPS)[number]>(
    (STEPS.includes(user.onboardingStep as (typeof STEPS)[number]) ? user.onboardingStep : "interests") as (typeof STEPS)[number],
  );
  const [topics, setTopics] = useState<string[]>(user.topics ?? []);
  const [freeText, setFreeText] = useState(user.freeText ?? "");
  const [sourceUrl, setSourceUrl] = useState("");
  const [sources, setSources] = useState<string[]>([]);
  const [kindle, setKindle] = useState(user.kindleEmail?.split("@")[0] ?? "");
  const [store, setStore] = useState(user.kindleStore || "com.br");
  const [hour, setHour] = useState(user.deliveryHour ?? 6);
  const [budget, setBudget] = useState(user.readingMinutes ?? 30);
  const [language, setLanguage] = useState(user.language ?? "both");
  const [cadence, setCadence] = useState(user.cadence ?? "daily");
  const [starterId, setStarterId] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const sender = useMemo(() => senderAddress(user.id, "send.kindleletter.com"), [user.id]);

  async function save(next: string, extra: Record<string, unknown> = {}) {
    setBusy(true);
    await fetch("/api/onboarding", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        step: next,
        topics,
        freeText,
        kindle,
        store,
        hour,
        budget,
        language,
        cadence,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        ...extra,
      }),
    });
    setBusy(false);
    setStep(next as (typeof STEPS)[number]);
  }

  async function addSource() {
    if (!sourceUrl) return;
    const response = await fetch("/api/sources", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ url: sourceUrl }),
    });
    const data = (await response.json()) as { title?: string; error?: string };
    if (response.ok) {
      setSources((current) => [...current, data.title || sourceUrl]);
      setSourceUrl("");
    } else {
      setStatus(data.error || "Could not add source");
    }
  }

  async function sendTest() {
    setBusy(true);
    setStatus(pt ? "Montando a edição de teste…" : "Building a test edition…");
    const response = await fetch("/api/editions/test", { method: "POST" });
    const data = (await response.json()) as { ok?: boolean; download?: string; error?: string; mocked?: boolean };
    setBusy(false);
    if (!response.ok) {
      setStatus(data.error || "Test failed");
      return;
    }
    setStatus(
      data.mocked
        ? pt
          ? `Envio local simulado. Baixe o EPUB: ${data.download}`
          : `Local send mocked. Download the EPUB: ${data.download}`
        : pt
          ? "Enviado. Abra o Kindle em Wi-Fi e espere um minuto."
          : "Sent. Open the Kindle on Wi-Fi and wait a minute.",
    );
  }

  return (
    <main className="mx-auto w-full max-w-lg px-5 py-8">
      <p className="kicker">Kindle Letter · {STEPS.indexOf(step) + 1}/5</p>
      {step === "interests" ? (
        <section className="mt-4">
          <h1 className="text-4xl">{pt ? "O que o jornal deve seguir?" : "What should the paper follow?"}</h1>
          <div className="mt-5 flex flex-wrap gap-2">
            {TOPICS.map((topic) => {
              const on = topics.includes(topic.id);
              return (
                <button
                  key={topic.id}
                  className="chip"
                  data-on={on}
                  type="button"
                  onClick={() => setTopics((current) => (on ? current.filter((id) => id !== topic.id) : [...current, topic.id]))}
                >
                  {pt ? topic.pt : topic.en}
                </button>
              );
            })}
          </div>
          <label className="mt-5 block text-sm">
            {pt ? "Mais alguma coisa" : "Anything else"}
            <input className="input mt-1" value={freeText} onChange={(e) => setFreeText(e.target.value)} placeholder={pt ? "ex.: regulação de IA, Bahia" : "e.g. AI regulation, Bahia"} />
          </label>
          <p className="mt-6 text-sm font-medium">{pt ? "Ou comece com um jornal pronto" : "Or start from a ready-made paper"}</p>
          <div className="mt-3 grid gap-2">
            {STARTER_EDITIONS.map((starter) => (
              <button
                key={starter.id}
                className="card text-left"
                data-on={starterId === starter.id}
                type="button"
                onClick={() => {
                  setStarterId(starter.id);
                  setTopics([...starter.topics]);
                }}
              >
                <p className="serif text-xl">{pt ? starter.pt : starter.en}</p>
                <p className="text-sm text-[var(--ink-soft)]">{pt ? starter.blurbPt : starter.blurbEn}</p>
              </button>
            ))}
          </div>
          <button className="btn mt-6 w-full" disabled={busy || topics.length === 0} onClick={() => save("sources")}>
            {pt ? "Continuar" : "Continue"}
          </button>
        </section>
      ) : null}

      {step === "sources" ? (
        <section className="mt-4">
          <h1 className="text-4xl">{pt ? "Suas fontes" : "Your sources"}</h1>
          <p className="mt-2 text-[var(--ink-soft)]">{pt ? "Opcional. Cole um site e nós achamos o RSS." : "Optional. Paste a site and we find the RSS."}</p>
          <div className="mt-4 flex gap-2">
            <input className="input" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="https://" />
            <button className="btn" type="button" onClick={addSource}>{pt ? "Add" : "Add"}</button>
          </div>
          <ul className="mt-3 text-sm">{sources.map((item) => <li key={item}>{item}</li>)}</ul>
          <button className="btn mt-6 w-full" onClick={() => save("kindle")}>{pt ? "Continuar" : "Continue"}</button>
        </section>
      ) : null}

      {step === "kindle" ? (
        <section className="mt-4">
          <h1 className="text-4xl">{pt ? "Seu Kindle" : "Your Kindle"}</h1>
          <label className="mt-4 block text-sm">
            {pt ? "Endereço do Kindle" : "Kindle address"}
            <div className="mt-1 flex items-center gap-2">
              <input className="input" value={kindle} onChange={(e) => setKindle(e.target.value)} placeholder="yourname" />
              <span className="text-sm">@kindle.com</span>
            </div>
          </label>
          <div className="card mt-4">
            <p className="text-sm">{pt ? "Aprove este remetente, uma vez só:" : "Approve this sender, once:"}</p>
            <p className="mt-2 font-mono text-sm" style={{ overflowWrap: "anywhere" }}>{sender}</p>
            <div className="mt-3"><CopyButton value={sender} label={pt ? "Copiar" : "Copy"} copied={pt ? "Copiado" : "Copied"} /></div>
          </div>
          <label className="mt-4 block text-sm">
            Amazon
            <select className="input mt-1" value={store} onChange={(e) => setStore(e.target.value)}>
              {AMAZON_STORES.map((item) => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </select>
          </label>
          <a className="btn btn-ghost mt-3 w-full" href={amazonDocsUrl(store)} target="_blank" rel="noreferrer">
            {pt ? "Abrir lista de e-mails aprovados" : "Open approved e-mail list"}
          </a>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm">
            <li>{pt ? "Entre na Amazon e abra Preferências de documentos pessoais." : "Sign in to Amazon and open Personal Document Settings."}</li>
            <li>{pt ? "Em Lista de e-mails aprovados, adicione o remetente acima." : "Under Approved Personal Document E-mail List, add the sender above."}</li>
            <li>{pt ? "Volte aqui e envie a edição de teste." : "Come back and send the test edition."}</li>
          </ol>
          <button className="btn mt-5 w-full" disabled={busy} onClick={async () => { await save("kindle"); await sendTest(); }}>
            {pt ? "Enviar edição de teste" : "Send test edition"}
          </button>
          {status ? <p className="mt-3 text-sm break-all">{status}</p> : null}
          <details className="mt-4 text-sm">
            <summary>{pt ? "Não chegou nada?" : "Nothing arrived?"}</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>{pt ? "O Kindle está no Wi-Fi?" : "Is the Kindle on Wi-Fi?"}</li>
              <li>{pt ? "O remetente está exatamente igual na lista aprovada?" : "Is the sender exactly the same on the approved list?"}</li>
              <li>{pt ? "O endereço termina em @kindle.com?" : "Does the address end in @kindle.com?"}</li>
              <li>{pt ? "Você pode baixar o EPUB e enviar pelo site da Amazon." : "You can download the EPUB and send it from Amazon's site."}</li>
            </ul>
          </details>
          <button
            className="btn btn-ghost mt-5 w-full"
            onClick={() => {
              if (!kindle.trim()) {
                setStatus(pt ? "Digite o endereço do Kindle para continuar." : "Enter the Kindle address to continue.");
                return;
              }
              void save("schedule");
            }}
          >
            {pt ? "Continuar" : "Continue"}
          </button>
        </section>
      ) : null}

      {step === "schedule" ? (
        <section className="mt-4">
          <h1 className="text-4xl">{pt ? "Quando chega?" : "When should it arrive?"}</h1>
          <label className="mt-4 block text-sm">
            {pt ? "Horário" : "Time"}
            <input
              className="input mt-1"
              type="time"
              value={`${String(hour).padStart(2, "0")}:00`}
              onChange={(e) => setHour(Number(e.target.value.split(":")[0] || 6))}
            />
          </label>
          <p className="mt-4 text-sm">{pt ? "Tempo de leitura" : "Reading budget"}</p>
          <div className="mt-2 flex gap-2">
            {[15, 30, 45].map((value) => (
              <button key={value} className="chip" data-on={budget === value} type="button" onClick={() => setBudget(value)}>{value} min</button>
            ))}
          </div>
          <p className="mt-4 text-sm">{pt ? "Idioma" : "Language"}</p>
          <div className="mt-2 flex gap-2">
            {[["pt", "Português"], ["en", "English"], ["both", pt ? "Os dois" : "Both"]].map(([value, label]) => (
              <button key={value} className="chip" data-on={language === value} type="button" onClick={() => setLanguage(value)}>{label}</button>
            ))}
          </div>
          <p className="mt-4 text-sm">{pt ? "Frequência" : "Cadence"}</p>
          <div className="mt-2 flex gap-2">
            <button className="chip" data-on={cadence === "daily"} type="button" onClick={() => setCadence("daily")}>{pt ? "Diário" : "Daily"}</button>
            <button className="chip" data-on={cadence === "weekly"} type="button" onClick={() => setCadence("weekly")}>{pt ? "Semanal" : "Weekly"}</button>
          </div>
          <button className="btn mt-6 w-full" onClick={() => save("done", { finish: true })}>{pt ? "Pronto" : "Done"}</button>
        </section>
      ) : null}

      {step === "done" ? (
        <section className="mt-4">
          <h1 className="text-4xl">{pt ? `Sua primeira edição chega amanhã às ${hour}:00` : `Your first edition arrives tomorrow at ${hour}:00`}</h1>
          <p className="mt-3 text-[var(--ink-soft)]">{pt ? "Pode fechar o navegador. O jornal aparece no Kindle." : "You can close the browser. The paper shows up on the Kindle."}</p>
          <button className="btn mt-6 w-full" disabled={busy} onClick={sendTest}>{pt ? "Enviar uma agora" : "Send one now"}</button>
          {status ? <p className="mt-3 text-sm break-all">{status}</p> : null}
          <a className="btn btn-ghost mt-3 w-full" href="/app">{pt ? "Ir para o jornal" : "Go to the paper"}</a>
        </section>
      ) : null}
    </main>
  );
}
