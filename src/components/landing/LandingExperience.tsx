"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { LocaleSwitch } from "@/components/LocaleSwitch";
import type { Locale } from "@/lib/i18n";
import {
  EDITIONS,
  landingCopy,
  storiesFor,
  totalMinutes,
  type Budget,
  type EditionId,
  type PaperLang,
} from "@/lib/landing";
import { KindleFrame } from "./KindleFrame";

export function LandingExperience({ locale, startLabel, signInLabel }: { locale: Locale; startLabel: string; signInLabel: string }) {
  const copy = landingCopy[locale];
  const [editionId, setEditionId] = useState<EditionId>(locale === "pt-BR" ? "brazil" : "ai");
  const [budget, setBudget] = useState<Budget>(30);
  const [lang, setLang] = useState<PaperLang>(locale === "pt-BR" ? "pt" : "en");
  const [openId, setOpenId] = useState<string | null>(null);
  const [annual, setAnnual] = useState(false);
  const [compare, setCompare] = useState(false);
  const [manifestoOpen, setManifestoOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!compare) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setCompare(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [compare]);

  const edition = EDITIONS.find((item) => item.id === editionId) ?? EDITIONS[0];
  const stories = useMemo(() => storiesFor(editionId, lang, budget), [editionId, lang, budget]);
  const dateLabel = locale === "pt-BR" ? "30 dez 2026" : "30 Dec 2026";

  function chooseEdition(id: EditionId) {
    setEditionId(id);
    setOpenId(null);
  }

  return (
    <div className="landing">
      <header className="landing-nav">
        <a href="#top" className="serif text-xl">
          Kindle Letter
        </a>
        <nav>
          <a href="#how">{copy.navHow}</a>
          <a href="#pricing">{copy.navPricing}</a>
          <LocaleSwitch locale={locale} />
          <Link href="/login">{signInLabel}</Link>
          <Link href="/login" className="btn btn-accent">
            {startLabel}
          </Link>
        </nav>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy">
          <h1>
            <span>{copy.headlineA}</span>
            <span>{copy.headlineB}</span>
          </h1>
          <p>{copy.sub}</p>
          <div className="hero-actions">
            <Link href="/login" className="btn btn-accent">
              {startLabel}
            </Link>
            <a href="#how" className="text-link">
              {copy.seeHow}
            </a>
            <a href="#try" className="text-link">
              {copy.seeDemo}
            </a>
          </div>
        </div>
        <div className="hero-device">
          <KindleFrame
            dateLabel={dateLabel}
            editionName={edition.name[locale]}
            stories={stories}
            openId={openId}
            onOpen={(id) => {
              setOpenId(id);
              document.getElementById("try")?.scrollIntoView({ behavior: "smooth" });
            }}
            onBack={() => setOpenId(null)}
            labels={copy}
          />
        </div>
      </section>

      <section className="trust" aria-label="Kindle Letter">
        {copy.trust.map(([title, body]) => (
          <article key={title}>
            <h2>{title}</h2>
            <p>{body}</p>
          </article>
        ))}
      </section>

      <section className="try" id="try">
        <p className="kicker">{copy.demoKicker}</p>
        <h2>{copy.demoTitle}</h2>
        <p className="lead">{copy.demoLead}</p>
        <div className="try-grid">
          <div className="try-controls">
            <div className="pill-row">
              {EDITIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="chip"
                  data-on={editionId === item.id}
                  onClick={() => chooseEdition(item.id)}
                >
                  {item.name[locale]}
                </button>
              ))}
            </div>
            <p className="control-label">{copy.budget}</p>
            <div className="pill-row">
              {([15, 30, 45] as Budget[]).map((value) => (
                <button
                  key={value}
                  type="button"
                  className="chip"
                  data-on={budget === value}
                  onClick={() => {
                    setBudget(value);
                    setOpenId(null);
                  }}
                >
                  {value} {copy.min}
                </button>
              ))}
            </div>
            <p className="control-label">{copy.language}</p>
            <div className="pill-row">
              {(
                [
                  ["en", "EN"],
                  ["pt", "PT-BR"],
                  ["both", copy.both],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className="chip"
                  data-on={lang === value}
                  onClick={() => {
                    setLang(value);
                    setOpenId(null);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="try-stat">
              {stories.length} {stories.length === 1 ? copy.story : copy.stories} · ~{totalMinutes(stories)} {copy.min}
            </p>
          </div>
          <KindleFrame
            dateLabel={dateLabel}
            editionName={edition.name[locale]}
            stories={stories}
            openId={openId}
            onOpen={setOpenId}
            onBack={() => setOpenId(null)}
            labels={copy}
          />
        </div>
      </section>

      <section className="how" id="how">
        <h2>{copy.howTitle}</h2>
        <ol>
          {copy.steps.map(([title, body], index) => (
            <li key={title}>
              <span>{index + 1}</span>
              <h3>{title}</h3>
              <p>{body}</p>
            </li>
          ))}
        </ol>
        <div className="sender-card">
          <code>u-you@send.kindleletter.com</code>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={async () => {
              await navigator.clipboard.writeText("u-you@send.kindleletter.com");
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1400);
            }}
          >
            {copied ? copy.copied : copy.copySender}
          </button>
          <a className="text-link" href="https://www.amazon.com.br/hz/mycd/myx#/home/content/pdocs/list" target="_blank" rel="noreferrer">
            {copy.amazon}
          </a>
        </div>
      </section>

      <section className="manifesto">
        <p className="kicker">{copy.manifestoKicker}</p>
        <h2>{copy.manifestoTitle}</h2>
        <p>{copy.manifesto}</p>
        {manifestoOpen ? <p>{copy.manifestoMore}</p> : null}
        <button type="button" className="text-link" onClick={() => setManifestoOpen((value) => !value)}>
          {manifestoOpen ? copy.readLess : copy.readMore}
        </button>
      </section>

      <section className="pricing" id="pricing">
        <h2>{copy.pricingTitle}</h2>
        <p className="lead">{copy.pricingLead}</p>
        <div className="billing-toggle" role="group" aria-label={copy.monthly}>
          <button type="button" className="chip" data-on={!annual} onClick={() => setAnnual(false)}>
            {copy.monthly}
          </button>
          <button type="button" className="chip" data-on={annual} onClick={() => setAnnual(true)}>
            {copy.annual}
          </button>
          <span>{copy.annualNote}</span>
        </div>
        <div className="price-grid">
          <article className="price-card">
            <p className="kicker">{copy.freeName}</p>
            <p className="price">{copy.freePrice}</p>
            <p>{copy.freeDetail}</p>
            <Link href="/login" className="btn btn-ghost">
              {copy.chooseFree}
            </Link>
          </article>
          <article className="price-card recommended">
            <p className="kicker">
              {copy.proName} · {copy.proBadge}
            </p>
            <p className="price">
              {annual ? copy.proYear : copy.proMonth}
              <span>{annual ? copy.perYear : copy.perMonth}</span>
            </p>
            <p>{copy.proDetail}</p>
            <Link href="/login" className="btn btn-accent">
              {copy.choosePro}
            </Link>
          </article>
        </div>
        <button type="button" className="text-link" onClick={() => setCompare(true)}>
          {copy.compare}
        </button>
      </section>

      <section className="faq">
        <h2>{copy.faqTitle}</h2>
        {copy.faqs.map(([question, answer]) => (
          <details key={question}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </section>

      {compare ? (
        <div className="modal-backdrop" role="presentation" onClick={() => setCompare(false)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="compare-title" onClick={(event) => event.stopPropagation()}>
            <div className="modal-head">
              <h2 id="compare-title">{copy.compareTitle}</h2>
              <button type="button" className="text-link" onClick={() => setCompare(false)}>
                {copy.close}
              </button>
            </div>
            <table>
              <thead>
                <tr>
                  <th />
                  <th>{copy.freeName}</th>
                  <th>{copy.proName}</th>
                </tr>
              </thead>
              <tbody>
                {copy.rows.map((row) => (
                  <tr key={row[0]}>
                    <th>{row[0]}</th>
                    <td>{row[1]}</td>
                    <td>{row[2]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}
