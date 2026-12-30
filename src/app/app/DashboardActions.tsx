"use client";

import { useState } from "react";

export function DashboardActions({
  locale,
  hasEdition,
  editionId,
}: {
  locale: string;
  hasEdition: boolean;
  editionId?: string;
}) {
  const pt = locale === "pt-BR";
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function generate() {
    setBusy(true);
    setStatus(pt ? "Montando a edição…" : "Building the edition…");
    const response = await fetch("/api/editions/now", { method: "POST" });
    const data = (await response.json()) as { error?: string };
    setBusy(false);
    if (!response.ok) {
      setStatus(data.error || "Failed");
      return;
    }
    window.location.reload();
  }

  async function resend() {
    if (!editionId) return;
    setBusy(true);
    const response = await fetch(`/api/editions/${editionId}/resend`, { method: "POST" });
    setBusy(false);
    setStatus(response.ok ? (pt ? "Reenviado." : "Resent.") : pt ? "Falhou." : "Failed.");
  }

  return (
    <div className="mt-5 space-y-3">
      <button className="btn w-full sm:w-auto" disabled={busy} onClick={generate}>
        {hasEdition ? (pt ? "Gerar outra agora" : "Generate another now") : pt ? "Gerar a primeira agora" : "Generate the first one now"}
      </button>
      {hasEdition ? (
        <button className="btn btn-ghost ml-0 sm:ml-2" disabled={busy} onClick={resend}>
          {pt ? "Reenviar" : "Resend"}
        </button>
      ) : null}
      {status ? <p className="text-sm">{status}</p> : null}
    </div>
  );
}
