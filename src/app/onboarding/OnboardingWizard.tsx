"use client";

import { useState } from "react";
import { STARTER_EDITIONS, TOPICS } from "@/lib/catalog";
import type { User } from "@/lib/db/schema";
import { DeviceSetup, type DeviceSetupValue } from "@/components/device/DeviceSetup";
import { defaultChannel, defaultLayout, isDeliveryChannel, isDeviceType, isLayoutPreset } from "@/lib/devices";

const STEPS = ["interests", "sources", "kindle", "schedule", "done"] as const;

export function OnboardingWizard({
  user,
  locale,
  appUrl,
}: {
  user: User;
  locale: "en" | "pt-BR";
  appUrl: string;
}) {
  const pt = locale === "pt-BR";
  const initialDevice = isDeviceType(user.deviceType) ? user.deviceType : "kindle";
  const [step, setStep] = useState<(typeof STEPS)[number]>(
    (STEPS.includes(user.onboardingStep as (typeof STEPS)[number]) ? user.onboardingStep : "interests") as (typeof STEPS)[number],
  );
  const [topics, setTopics] = useState<string[]>(user.topics ?? []);
  const [freeText, setFreeText] = useState(user.freeText ?? "");
  const [sourceUrl, setSourceUrl] = useState("");
  const [sources, setSources] = useState<string[]>([]);
  const [device, setDevice] = useState<DeviceSetupValue>({
    deviceType: initialDevice,
    kindle: user.kindleEmail?.split("@")[0] ?? "",
    store: user.kindleStore || "com.br",
    koboEmail: user.koboEmail ?? "",
    channel: isDeliveryChannel(user.koboChannel) ? user.koboChannel : defaultChannel(initialDevice),
    layoutPreset: isLayoutPreset(user.layoutPreset) ? user.layoutPreset : defaultLayout(initialDevice),
  });
  const [hour, setHour] = useState(user.deliveryHour ?? 6);
  const [budget, setBudget] = useState(user.readingMinutes ?? 30);
  const [language, setLanguage] = useState(user.language ?? "both");
  const [cadence, setCadence] = useState(user.cadence ?? "daily");
  const [starterId, setStarterId] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(next: string, extra: Record<string, unknown> = {}) {
    setBusy(true);
    await fetch("/api/onboarding", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        step: next,
        topics,
        freeText,
        kindle: device.kindle,
        store: device.store,
        koboEmail: device.koboEmail,
        deviceType: device.deviceType,
        channel: device.channel,
        layoutPreset: device.layoutPreset,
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
    const reader = device.deviceType === "kindle" ? "Kindle" : device.deviceType === "kobo" ? "Kobo" : pt ? "leitor" : "reader";
    setStatus(
      data.mocked
        ? pt
          ? `Envio local simulado. Baixe o EPUB: ${data.download}`
          : `Local send mocked. Download the EPUB: ${data.download}`
        : pt
          ? `Enviado. Abra o ${reader} em Wi-Fi e espere um minuto.`
          : `Sent. Open the ${reader} on Wi-Fi and wait a minute.`,
    );
  }

  function canContinueDevice() {
    if (device.deviceType === "kindle" && !device.kindle.trim()) {
      setStatus(pt ? "Digite o endereço do Kindle para continuar." : "Enter the Kindle address to continue.");
      return false;
    }
    if (device.deviceType === "kobo" && device.channel === "email" && !device.koboEmail.trim()) {
      setStatus(pt ? "Digite o endereço Send to Kobo para continuar." : "Enter the Send to Kobo address to continue.");
      return false;
    }
    return true;
  }

  const doneLine =
    device.deviceType === "kindle"
      ? pt
        ? "Pode fechar o navegador. O jornal aparece no Kindle."
        : "You can close the browser. The paper shows up on the Kindle."
      : device.deviceType === "kobo"
        ? pt
          ? "Pode fechar o navegador. O jornal chega no Kobo."
          : "You can close the browser. The paper shows up on the Kobo."
        : pt
          ? "Pode fechar o navegador. Abra o catálogo OPDS no leitor de manhã."
          : "You can close the browser. Open the OPDS catalog on the reader in the morning.";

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
          <h1 className="text-4xl">{pt ? "Seu leitor" : "Your reader"}</h1>
          <div className="mt-4">
            <DeviceSetup
              locale={locale}
              userId={user.id}
              senderDomain="send.kindleletter.com"
              opdsToken={user.opdsToken || ""}
              appUrl={appUrl}
              value={device}
              onChange={setDevice}
            />
          </div>
          <button className="btn mt-5 w-full" disabled={busy} onClick={async () => { if (!canContinueDevice()) return; await save("kindle"); await sendTest(); }}>
            {pt ? "Enviar edição de teste" : "Send test edition"}
          </button>
          {status ? <p className="mt-3 text-sm break-all">{status}</p> : null}
          {device.deviceType === "kindle" ? (
            <details className="mt-4 text-sm">
              <summary>{pt ? "Não chegou nada?" : "Nothing arrived?"}</summary>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>{pt ? "O Kindle está no Wi-Fi?" : "Is the Kindle on Wi-Fi?"}</li>
                <li>{pt ? "O remetente está exatamente igual na lista aprovada?" : "Is the sender exactly the same on the approved list?"}</li>
                <li>{pt ? "O endereço termina em @kindle.com?" : "Does the address end in @kindle.com?"}</li>
                <li>{pt ? "Você pode baixar o EPUB e enviar pelo site da Amazon." : "You can download the EPUB and send it from Amazon's site."}</li>
              </ul>
            </details>
          ) : null}
          <button
            className="btn btn-ghost mt-5 w-full"
            onClick={() => {
              if (!canContinueDevice()) return;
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
            {[15, 30, 45].map((minutes) => (
              <button key={minutes} className="chip" data-on={budget === minutes} type="button" onClick={() => setBudget(minutes)}>{minutes} min</button>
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
          <p className="mt-3 text-[var(--ink-soft)]">{doneLine}</p>
          <button className="btn mt-6 w-full" disabled={busy} onClick={sendTest}>{pt ? "Enviar uma agora" : "Send one now"}</button>
          {status ? <p className="mt-3 text-sm break-all">{status}</p> : null}
          <a className="btn btn-ghost mt-3 w-full" href="/app">{pt ? "Ir para o jornal" : "Go to the paper"}</a>
        </section>
      ) : null}
    </main>
  );
}
