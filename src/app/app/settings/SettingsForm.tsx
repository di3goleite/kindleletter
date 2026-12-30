"use client";

import { useState } from "react";
import type { DeviceTarget, User } from "@/lib/db/schema";
import { TOPICS } from "@/lib/catalog";
import { CopyButton } from "@/components/CopyButton";
import { DeviceSetup, type DeviceSetupValue } from "@/components/device/DeviceSetup";
import { defaultChannel, defaultLayout, isDeliveryChannel, isDeviceType, isLayoutPreset, type DeviceType } from "@/lib/devices";

export function SettingsForm({
  user,
  sources,
  sender,
  inbound,
  appUrl,
  targets,
}: {
  user: User;
  sources: { id: string; title: string; url: string }[];
  sender: string;
  inbound: string;
  appUrl: string;
  targets: DeviceTarget[];
}) {
  const pt = user.locale === "pt-BR";
  const initialDevice = isDeviceType(user.deviceType) ? user.deviceType : "kindle";
  const [topics, setTopics] = useState(user.topics ?? []);
  const [freeText, setFreeText] = useState(user.freeText ?? "");
  const [device, setDevice] = useState<DeviceSetupValue>({
    deviceType: initialDevice,
    kindle: user.kindleEmail ?? "",
    store: user.kindleStore || "com.br",
    koboEmail: user.koboEmail ?? "",
    channel: isDeliveryChannel(user.koboChannel) ? user.koboChannel : defaultChannel(initialDevice),
    layoutPreset: isLayoutPreset(user.layoutPreset) ? user.layoutPreset : defaultLayout(initialDevice),
  });
  const [hour, setHour] = useState(user.deliveryHour);
  const [budget, setBudget] = useState(user.readingMinutes);
  const [sourceUrl, setSourceUrl] = useState("");
  const [savedUrl, setSavedUrl] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [extraType, setExtraType] = useState<DeviceType>("kobo");
  const [extraEmail, setExtraEmail] = useState("");

  async function save() {
    await fetch("/api/onboarding", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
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
        step: "done",
      }),
    });
    setStatus(pt ? "Salvo." : "Saved.");
  }

  return (
    <main className="space-y-6">
      <h1 className="text-4xl">{pt ? "Ajustes" : "Settings"}</h1>
      <section className="card">
        <h2 className="text-2xl">{pt ? "Interesses" : "Interests"}</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {TOPICS.map((topic) => {
            const on = topics.includes(topic.id);
            return (
              <button key={topic.id} className="chip" data-on={on} type="button" onClick={() => setTopics((current) => on ? current.filter((id) => id !== topic.id) : [...current, topic.id])}>
                {pt ? topic.pt : topic.en}
              </button>
            );
          })}
        </div>
        <input className="input mt-3" value={freeText} onChange={(e) => setFreeText(e.target.value)} />
      </section>
      <section className="card">
        <h2 className="text-2xl">{pt ? "Leitores" : "Readers"}</h2>
        <p className="mt-2 text-sm text-[var(--ink-soft)]">{pt ? "Remetente pessoal" : "Personal sender"} · <span className="font-mono">{sender}</span></p>
        <div className="mt-4">
          <DeviceSetup
            locale={user.locale === "pt-BR" ? "pt-BR" : "en"}
            userId={user.id}
            senderDomain="send.kindleletter.com"
            opdsToken={user.opdsToken || ""}
            appUrl={appUrl}
            value={device}
            onChange={setDevice}
          />
        </div>
        {targets.length > 0 ? (
          <ul className="mt-4 text-sm">
            {targets.map((target) => (
              <li key={target.id} className="flex items-center justify-between gap-2 py-1">
                <span>{target.deviceType} · {target.channel}{target.email ? ` · ${target.email}` : ""}</span>
                <button
                  className="text-sm underline"
                  type="button"
                  onClick={async () => {
                    await fetch("/api/devices", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: target.id }) });
                    window.location.reload();
                  }}
                >
                  {pt ? "Remover" : "Remove"}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="mt-4 grid gap-2">
          <p className="text-sm">{pt ? "Adicionar outro leitor" : "Add another reader"}</p>
          <select className="input" value={extraType} onChange={(e) => setExtraType(e.target.value as DeviceType)}>
            <option value="kindle">Kindle</option>
            <option value="kobo">Kobo</option>
            <option value="xteink">Xteink</option>
            <option value="other">{pt ? "Outro e-reader" : "Other e-reader"}</option>
          </select>
          {extraType === "kindle" || extraType === "kobo" ? (
            <input className="input" value={extraEmail} onChange={(e) => setExtraEmail(e.target.value)} placeholder={extraType === "kobo" ? "name@cloud.kobo.com" : "name@kindle.com"} />
          ) : null}
          <button
            className="btn btn-ghost"
            type="button"
            onClick={async () => {
              await fetch("/api/devices", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ deviceType: extraType, email: extraEmail, channel: extraType === "kobo" || extraType === "kindle" ? "email" : "opds" }),
              });
              window.location.reload();
            }}
          >
            {pt ? "Adicionar leitor" : "Add reader"}
          </button>
        </div>
      </section>
      <section className="card">
        <h2 className="text-2xl">{pt ? "Horário" : "Schedule"}</h2>
        <input className="input mt-3" type="number" min={0} max={23} value={hour} onChange={(e) => setHour(Number(e.target.value))} />
        <div className="mt-3 flex gap-2">
          {[15, 30, 45].map((value) => (
            <button key={value} className="chip" data-on={budget === value} type="button" onClick={() => setBudget(value)}>{value} min</button>
          ))}
        </div>
      </section>
      <section className="card">
        <h2 className="text-2xl">{pt ? "Fontes" : "Sources"}</h2>
        <ul className="mt-2 text-sm">{sources.map((source) => <li key={source.id}>{source.title}</li>)}</ul>
        <div className="mt-3 flex gap-2">
          <input className="input" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="https://" />
          <button className="btn" type="button" onClick={async () => {
            await fetch("/api/sources", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url: sourceUrl }) });
            window.location.reload();
          }}>{pt ? "Add" : "Add"}</button>
        </div>
      </section>
      <section className="card">
        <h2 className="text-2xl">{pt ? "Guardar para a próxima" : "Save to next edition"}</h2>
        <p className="mt-2 text-sm">{pt ? "Encaminhe newsletters para" : "Forward newsletters to"} <span className="font-mono">{inbound}</span></p>
        <div className="mt-2"><CopyButton value={inbound} label={pt ? "Copiar" : "Copy"} copied={pt ? "Copiado" : "Copied"} /></div>
        <div className="mt-3 flex gap-2">
          <input className="input" value={savedUrl} onChange={(e) => setSavedUrl(e.target.value)} placeholder="https://" />
          <button className="btn" type="button" onClick={async () => {
            await fetch("/api/save", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url: savedUrl }) });
            setSavedUrl("");
            setStatus(pt ? "Guardado." : "Saved.");
          }}>{pt ? "Guardar" : "Save"}</button>
        </div>
        <p className="mt-3 text-sm">
          {pt ? "Bookmarklet:" : "Bookmarklet:"}{" "}
          <a className="underline" href={`javascript:(function(){location.href='${typeof window === "undefined" ? "" : window.location.origin}/save?url='+encodeURIComponent(location.href)})()`}>
            Save to Kindle Letter
          </a>
        </p>
      </section>
      <button className="btn" onClick={save}>{pt ? "Salvar" : "Save"}</button>
      {status ? <p className="text-sm">{status}</p> : null}
      <form action="/api/auth/logout" method="post"><button className="btn btn-ghost" type="submit">{pt ? "Sair" : "Sign out"}</button></form>
      <form action="/api/account/delete" method="post"><button className="text-sm underline" type="submit">{pt ? "Apagar conta e dados" : "Delete account and data"}</button></form>
    </main>
  );
}
