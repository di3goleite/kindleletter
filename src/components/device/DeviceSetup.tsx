"use client";

import { useMemo, useState } from "react";
import { AMAZON_STORES, amazonDocsUrl, senderAddress } from "@/lib/kindle";
import { CopyButton } from "@/components/CopyButton";
import { DEVICE_TYPES, type DeliveryChannel, type DeviceType, type LayoutPreset } from "@/lib/devices";
import { opdsCatalogUrl } from "@/lib/opds-token";

const DEVICE_LABELS: Record<DeviceType, { en: string; pt: string; hintEn: string; hintPt: string }> = {
  kindle: { en: "Kindle", pt: "Kindle", hintEn: "Send to Kindle email", hintPt: "E-mail Send to Kindle" },
  kobo: { en: "Kobo", pt: "Kobo", hintEn: "Send to Kobo, Drive, or Dropbox", hintPt: "E-mail Send to Kobo, Drive ou Dropbox" },
  xteink: { en: "Xteink", pt: "Xteink", hintEn: "X3 / X4 / X4 Pro via OPDS", hintPt: "X3 / X4 / X4 Pro via OPDS" },
  other: { en: "Other e-reader", pt: "Outro e-reader", hintEn: "KOReader, BOOX, PocketBook, EPUB", hintPt: "KOReader, BOOX, PocketBook, EPUB" },
};

export type DeviceSetupValue = {
  deviceType: DeviceType;
  kindle: string;
  store: string;
  koboEmail: string;
  channel: DeliveryChannel;
  layoutPreset: LayoutPreset;
};

export function DeviceSetup({
  locale,
  userId,
  senderDomain,
  opdsToken,
  appUrl,
  value,
  onChange,
  onRotate,
  latestDownload,
}: {
  locale: "en" | "pt-BR";
  userId: string;
  senderDomain: string;
  opdsToken: string;
  appUrl: string;
  value: DeviceSetupValue;
  onChange: (next: DeviceSetupValue) => void;
  onRotate?: (url: string) => void;
  latestDownload?: string | null;
}) {
  const pt = locale === "pt-BR";
  const [tab, setTab] = useState<"crosspoint" | "stock">("crosspoint");
  const [confirmRotate, setConfirmRotate] = useState(false);
  const [token, setToken] = useState(opdsToken);
  const sender = useMemo(() => senderAddress(userId, senderDomain), [userId, senderDomain]);
  const catalog = opdsCatalogUrl(appUrl, token);

  function patch(partial: Partial<DeviceSetupValue>) {
    onChange({ ...value, ...partial });
  }

  async function rotate() {
    const response = await fetch("/api/opds/rotate", { method: "POST" });
    const data = (await response.json()) as { url?: string; token?: string };
    if (data.token) setToken(data.token);
    if (data.url) onRotate?.(data.url);
    setConfirmRotate(false);
  }

  return (
    <div>
      <p className="text-sm">{pt ? "Qual é o seu leitor?" : "Which reader do you use?"}</p>
      <div className="mt-3 grid gap-2">
        {DEVICE_TYPES.map((id) => {
          const item = DEVICE_LABELS[id];
          return (
            <button
              key={id}
              className="card text-left"
              data-on={value.deviceType === id}
              type="button"
              onClick={() =>
                patch({
                  deviceType: id,
                  layoutPreset: id === "xteink" ? "pocket" : value.layoutPreset === "pocket" && value.deviceType === "xteink" ? "standard" : value.layoutPreset,
                  channel: id === "kobo" ? value.channel || "email" : id === "kindle" ? "email" : "opds",
                })
              }
            >
              <p className="serif text-xl">{pt ? item.pt : item.en}</p>
              <p className="text-sm text-[var(--ink-soft)]">{pt ? item.hintPt : item.hintEn}</p>
            </button>
          );
        })}
      </div>

      <p className="mt-5 text-sm">{pt ? "Tamanho da página" : "Page layout"}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button className="chip" data-on={value.layoutPreset === "standard"} type="button" onClick={() => patch({ layoutPreset: "standard" })}>
          {pt ? "Padrão (6–7\" Kindle/Kobo)" : "Standard (6–7\" Kindle/Kobo)"}
        </button>
        <button className="chip" data-on={value.layoutPreset === "pocket"} type="button" onClick={() => patch({ layoutPreset: "pocket" })}>
          {pt ? "Bolso (4,3\" Xteink)" : "Pocket (4.3\" Xteink)"}
        </button>
      </div>

      {value.deviceType === "kindle" ? (
        <section className="mt-5">
          <h2 className="text-3xl">{pt ? "Seu Kindle" : "Your Kindle"}</h2>
          <label className="mt-4 block text-sm">
            {pt ? "Endereço do Kindle" : "Kindle address"}
            <div className="mt-1 flex items-center gap-2">
              <input className="input" value={value.kindle} onChange={(e) => patch({ kindle: e.target.value })} placeholder="yourname" />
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
            <select className="input mt-1" value={value.store} onChange={(e) => patch({ store: e.target.value })}>
              {AMAZON_STORES.map((item) => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </select>
          </label>
          <a className="btn btn-ghost mt-3 w-full" href={amazonDocsUrl(value.store)} target="_blank" rel="noreferrer">
            {pt ? "Abrir lista de e-mails aprovados" : "Open approved e-mail list"}
          </a>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm">
            <li>{pt ? "Entre na Amazon e abra Preferências de documentos pessoais." : "Sign in to Amazon and open Personal Document Settings."}</li>
            <li>{pt ? "Em Lista de e-mails aprovados, adicione o remetente acima." : "Under Approved Personal Document E-mail List, add the sender above."}</li>
            <li>{pt ? "Volte aqui e envie a edição de teste." : "Come back and send the test edition."}</li>
          </ol>
        </section>
      ) : null}

      {value.deviceType === "kobo" ? (
        <section className="mt-5">
          <h2 className="text-3xl">{pt ? "Seu Kobo" : "Your Kobo"}</h2>
          <p className="mt-2 text-sm text-[var(--ink-soft)]">
            {pt
              ? "O Send to Kobo / Kobo Cloud aceita EPUB comum, até 200 MB. Drive, Dropbox e USB podem usar KEPUB."
              : "Send to Kobo / Kobo Cloud accepts standard EPUB, up to 200 MB. Drive, Dropbox, and USB can use KEPUB."}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {([
              ["email", pt ? "E-mail" : "Email"],
              ["drive", "Google Drive"],
              ["dropbox", "Dropbox"],
              ["download", pt ? "Só baixar" : "Download only"],
            ] as const).map(([id, label]) => (
              <button key={id} className="chip" data-on={value.channel === id} type="button" onClick={() => patch({ channel: id })}>
                {label}
              </button>
            ))}
          </div>
          {value.channel === "email" ? (
            <>
              <label className="mt-4 block text-sm">
                {pt ? "Endereço Send to Kobo" : "Send to Kobo address"}
                <input
                  className="input mt-1"
                  value={value.koboEmail}
                  onChange={(e) => patch({ koboEmail: e.target.value })}
                  placeholder="yourname-XXXXXXXX@cloud.kobo.com"
                />
              </label>
              <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm">
                <li>{pt ? "No Kobo.com: Minha conta → Meus livros → Enviar → Por e-mail." : "On Kobo.com: My Account → My Books → Upload → By Email."}</li>
                <li>{pt ? "Copie o endereço @cloud.kobo.com e cole acima." : "Copy the @cloud.kobo.com address and paste it above."}</li>
                <li>{pt ? "A edição chega como EPUB. O Kobo converte na sincronização." : "The edition arrives as EPUB. Kobo converts it when you sync."}</li>
              </ol>
            </>
          ) : null}
          {value.channel === "drive" ? (
            <div className="card mt-4">
              <p className="text-sm">{pt ? "Cada manhã o KEPUB cai na pasta Rakuten Kobo do Google Drive. Sem as chaves OAuth, o envio local é simulado." : "Each morning the KEPUB lands in the Google Drive Rakuten Kobo folder. Without OAuth keys, the local drop is simulated."}</p>
              <a className="btn mt-3 w-full" href="/api/oauth/google-drive/start">{pt ? "Conectar Google Drive" : "Connect Google Drive"}</a>
            </div>
          ) : null}
          {value.channel === "dropbox" ? (
            <div className="card mt-4">
              <p className="text-sm">{pt ? "Cada manhã o KEPUB cai em Apps/Rakuten Kobo no Dropbox. Sem as chaves OAuth, o envio local é simulado." : "Each morning the KEPUB lands in Dropbox Apps/Rakuten Kobo. Without OAuth keys, the local drop is simulated."}</p>
              <a className="btn mt-3 w-full" href="/api/oauth/dropbox/start">{pt ? "Conectar Dropbox" : "Connect Dropbox"}</a>
            </div>
          ) : null}
        </section>
      ) : null}

      {value.deviceType === "xteink" || value.deviceType === "other" ? (
        <section className="mt-5">
          <h2 className="text-3xl">{value.deviceType === "xteink" ? (pt ? "Seu Xteink" : "Your Xteink") : pt ? "Outro e-reader" : "Other e-reader"}</h2>
          <div className="card mt-4">
            <p className="text-sm">{pt ? "Seu catálogo OPDS privado. O token vai no link; o leitor não pede senha." : "Your private OPDS catalog. The token is in the link; the reader does not ask for a password."}</p>
            <p className="mt-2 font-mono text-sm" style={{ overflowWrap: "anywhere" }}>{catalog}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <CopyButton value={catalog} label={pt ? "Copiar" : "Copy"} copied={pt ? "Copiado" : "Copied"} />
              <button className="btn btn-ghost" type="button" onClick={() => setConfirmRotate(true)}>
                {pt ? "Trocar link" : "Rotate link"}
              </button>
            </div>
            {confirmRotate ? (
              <div className="mt-3 text-sm">
                <p>{pt ? "O link antigo para de funcionar. Continuar?" : "The old link will stop working. Continue?"}</p>
                <div className="mt-2 flex gap-2">
                  <button className="btn" type="button" onClick={() => void rotate()}>{pt ? "Trocar agora" : "Rotate now"}</button>
                  <button className="btn btn-ghost" type="button" onClick={() => setConfirmRotate(false)}>{pt ? "Cancelar" : "Cancel"}</button>
                </div>
              </div>
            ) : null}
          </div>

          {value.deviceType === "xteink" ? (
            <div className="mt-4 flex gap-2">
              <button className="chip" data-on={tab === "crosspoint"} type="button" onClick={() => setTab("crosspoint")}>CrossPoint</button>
              <button className="chip" data-on={tab === "stock"} type="button" onClick={() => setTab("stock")}>{pt ? "Firmware original" : "Stock firmware"}</button>
            </div>
          ) : null}

          {value.deviceType === "other" || tab === "crosspoint" ? (
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm">
              <li>{pt ? "No CrossPoint: Ajustes → Conectividade → Servidores OPDS." : "On CrossPoint: Settings → Connectivity → OPDS Servers."}</li>
              <li>{pt ? "Cole o link OPDS acima. Deixe usuário e senha em branco." : "Paste the OPDS URL above. Leave username and password blank."}</li>
              <li>{pt ? "Abra o catálogo no Wi-Fi e toque na edição de hoje." : "Open the catalog on Wi-Fi and tap today's edition."}</li>
            </ol>
          ) : (
            <div className="mt-4 text-sm">
              <p>{pt ? "No firmware Licorice, o X4 Pro também abre catálogos OPDS. Se preferir o envio manual:" : "On Licorice stock firmware, the X4 Pro can also open OPDS catalogs. If you prefer a manual transfer:"}</p>
              <ol className="mt-2 list-decimal space-y-2 pl-5">
                <li>{pt ? "Baixe o EPUB no celular." : "Download the EPUB on your phone."}</li>
                <li>{pt ? "No leitor, abra a transferência Wi-Fi e envie o arquivo." : "On the reader, open Wi-Fi transfer and upload the file."}</li>
              </ol>
              {latestDownload ? (
                <a className="btn mt-3 w-full" href={latestDownload}>{pt ? "Baixar EPUB" : "Download EPUB"}</a>
              ) : null}
              <details className="mt-3">
                <summary>{pt ? "Atalho para quem usa terminal" : "Helper for people who use a terminal"}</summary>
                <pre className="mt-2 overflow-auto rounded-xl bg-[var(--paper-2)] p-3 text-xs">{`# After the reader shows its File Transfer address
curl -L "${catalog}" -o catalog.xml
# Then upload today's .epub from the catalog to http://READER_IP/`}</pre>
              </details>
            </div>
          )}
          {value.deviceType === "other" ? (
            <p className="mt-3 text-sm text-[var(--ink-soft)]">
              {pt ? "KOReader, BOOX e PocketBook abrem o mesmo link OPDS 1.2 ou 2.0." : "KOReader, BOOX, and PocketBook open the same OPDS 1.2 or 2.0 link."}
            </p>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
