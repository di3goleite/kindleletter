"use client";

import { useState } from "react";

export function LoginForm({
  locale,
  demo,
  copy,
}: {
  locale: string;
  demo: boolean;
  copy: { email: string; sendLink: string; checkEmail: string; demoLink: string };
}) {
  const [email, setEmail] = useState(demo ? "diego@kindleletter.local" : "");
  const [status, setStatus] = useState<string | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const response = await fetch("/api/auth/magic", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, timezone, locale }),
    });
    const data = (await response.json()) as { ok?: boolean; demoLink?: string; error?: string };
    setBusy(false);
    if (!response.ok) {
      setStatus(data.error || "Could not send");
      return;
    }
    setStatus(copy.checkEmail);
    setLink(data.demoLink ?? null);
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <label className="block text-sm">
        {copy.email}
        <input className="input mt-1" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <button className="btn w-full" disabled={busy} type="submit">{copy.sendLink}</button>
      {demo ? (
        <a className="btn btn-ghost w-full" href="/api/auth/demo">
          {locale === "pt-BR" ? "Entrar na demo" : "Enter the demo"}
        </a>
      ) : null}
      {status ? <p className="text-sm">{status}</p> : null}
      {link ? (
        <p className="text-sm break-all">
          {copy.demoLink}: <a className="underline" href={link}>{link}</a>
        </p>
      ) : null}
    </form>
  );
}
