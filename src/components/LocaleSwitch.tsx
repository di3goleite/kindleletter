"use client";

export function LocaleSwitch({ locale }: { locale: "en" | "pt-BR" }) {
  async function setLocale(next: "en" | "pt-BR") {
    await fetch("/api/locale", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ locale: next }),
    });
    window.location.reload();
  }
  return (
    <div className="flex gap-2 text-sm">
      <button className={locale === "en" ? "font-semibold" : "opacity-60"} onClick={() => setLocale("en")}>
        EN
      </button>
      <span className="opacity-40">/</span>
      <button className={locale === "pt-BR" ? "font-semibold" : "opacity-60"} onClick={() => setLocale("pt-BR")}>
        PT
      </button>
    </div>
  );
}
