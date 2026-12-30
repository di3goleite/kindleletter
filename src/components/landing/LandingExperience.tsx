"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { LocaleSwitch } from "@/components/LocaleSwitch";
import type { Locale } from "@/lib/i18n";
import {
  EDITIONS,
  SOURCE_PILLS,
  landingCopy,
  storiesFor,
  totalMinutes,
  type Budget,
  type EditionId,
  type PaperLang,
} from "@/lib/landing";
import { KindleFrame, type KindleView, type ReaderDevice } from "./KindleFrame";

export function LandingExperience({ locale, startLabel, signInLabel }: { locale: Locale; startLabel: string; signInLabel: string }) {
  const copy = landingCopy[locale];
  const [editionId, setEditionId] = useState<EditionId>(locale === "pt-BR" ? "brazil" : "ai");
  const [budget, setBudget] = useState<Budget>(15);
  const [lang, setLang] = useState<PaperLang>(locale === "pt-BR" ? "pt" : "en");
  const [sources, setSources] = useState<string[]>([...SOURCE_PILLS]);
  const [view, setView] = useState<KindleView>("front");
  const [device, setDevice] = useState<ReaderDevice>("kindle");
  const [openId, setOpenId] = useState<string | null>(null);
  const [annual, setAnnual] = useState(false);
  const [compare, setCompare] = useState(false);
  const [manifestoOpen, setManifestoOpen] = useState(false);

  useEffect(() => {
    if (!compare) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setCompare(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [compare]);

  const edition = EDITIONS.find((item) => item.id === editionId) ?? EDITIONS[0];
  const stories = useMemo(() => storiesFor(editionId, lang, budget, sources), [editionId, lang, budget, sources]);
  const heroStories = useMemo(() => storiesFor(editionId, lang, 15, SOURCE_PILLS), [editionId, lang]);
  const heroStatus = `06:00 · ${copy.status.includes("Entregue") ? "Entregue" : "Delivered"} · ${heroStories.length} ${heroStories.length === 1 ? copy.story : copy.stories} · ${totalMinutes(heroStories)} ${copy.min}`;
  const dateLabel = locale === "pt-BR" ? "30 dez 2026" : "30 Dec 2026";
  const scanned = 12 + sources.length * 7;
  const kept = stories.length;
  const filtered = Math.max(0, scanned - kept);
  const labels = {
    stories: copy.stories,
    story: copy.story,
    min: copy.min,
    why: copy.why,
    takeaways: copy.takeaways,
    scan: copy.scan,
    cover: copy.cover,
    front: copy.front,
    article: copy.article,
    morning: copy.morning,
  };

  function toggleSource(source: string) {
    setSources((current) => {
      const next = current.includes(source) ? current.filter((item) => item !== source) : [...current, source];
      return next.length === 0 ? current : next;
    });
    setView("front");
    setOpenId(null);
  }

  function sourceLabel(source: string) {
    if (source === "Your newsletters") return locale === "pt-BR" ? "Suas newsletters" : source;
    return source;
  }

  return (
    <div className="landing">
      <div className="masthead-bar">
        <p>{dateLabel}</p>
        <a href="#top" className="masthead-name">Kindle Letter</a>
        <p>{copy.mastheadWeather}</p>
      </div>

      <header className="pill-nav">
        <a href="#top" className="brand">
          <i aria-hidden="true" />
          Kindle Letter
        </a>
        <nav>
          <a href="#how">{copy.navHow}</a>
          <a href="#studio">{copy.seeDemo}</a>
          <a href="#pricing">{copy.navPricing}</a>
          <LocaleSwitch locale={locale} />
          <Link href="/login">{signInLabel}</Link>
          <Link href="/login" className="cta">{startLabel}</Link>
        </nav>
      </header>

      <section className="hero-morning" id="top">
        <Image
          src="/images/morning-hero.jpg"
          alt={copy.heroAlt}
          fill
          preload
          fetchPriority="high"
          sizes="100vw"
          className="hero-photo"
        />
        <div className="hero-scrim" aria-hidden="true" />
        <div className="hero-ink-copy">
          <p className="micro">{copy.heroKicker}</p>
          <h1>
            <span>{copy.headlineA}</span>
            <em>{copy.headlineB}</em>
          </h1>
          <p className="hero-sub">{copy.sub}</p>
          <div className="hero-cta">
            <Link href="/login" className="cta">{startLabel}</Link>
            <a href="#studio" className="quiet-link">{copy.seeDemo}</a>
          </div>
          <p className="device-line">{copy.worksOn}</p>
          <p className="demand">
            <span className="demand-mark" aria-hidden="true" />
            {copy.demand}
          </p>
        </div>
        <p className="hero-folio">{copy.folio}</p>
      </section>

      <section className="hero-device paper">
        <p className="micro device-shelf-kicker">{copy.worksOn}</p>
        <div className="device-trio">
          <figure className="device-side">
            <KindleFrame
              device="kobo"
              dateLabel={dateLabel}
              editionName={edition.name[locale]}
              stories={heroStories}
              view="cover"
              openId={null}
              onView={() => undefined}
              onOpen={() => document.getElementById("studio")?.scrollIntoView({ behavior: "smooth" })}
              labels={labels}
              compact
            />
            <figcaption><b>Kobo</b>{copy.koboBadge}</figcaption>
          </figure>
          <div className="hero-stage">
            <KindleFrame
              device="kindle"
              dateLabel={dateLabel}
              editionName={edition.name[locale]}
              stories={heroStories}
              view="front"
              openId={null}
              onView={() => undefined}
              onOpen={() => document.getElementById("studio")?.scrollIntoView({ behavior: "smooth" })}
              labels={labels}
              compact
            />
            <aside className="float-status">
              <i />
              <div>
                <strong>{heroStatus}</strong>
                <span>{copy.kindleBadge}</span>
              </div>
            </aside>
            <p className="device-name"><b>Kindle</b><span>{copy.kindleBadge}</span></p>
          </div>
          <figure className="device-side">
            <KindleFrame
              device="xteink"
              dateLabel={dateLabel}
              editionName={edition.name[locale]}
              stories={heroStories}
              view="cover"
              openId={null}
              onView={() => undefined}
              onOpen={() => document.getElementById("studio")?.scrollIntoView({ behavior: "smooth" })}
              labels={labels}
              compact
            />
            <figcaption><b>Xteink</b>{copy.xteinkBadge}</figcaption>
          </figure>
        </div>
      </section>

      <section className="contrast paper">
        <div className="section-head">
          <p className="micro">{copy.haveTitle}</p>
          <h2>{locale === "pt-BR" ? "Duas manhãs. Só uma termina." : "Two mornings. Only one of them ends."}</h2>
        </div>
        <div className="contrast-grid">
          <article className="chaos">
            <p className="micro">{copy.haveTitle}</p>
            <div className="phone-chaos" aria-hidden="true">
              <div className="phone-chaos-bar">
                <span>7:48</span>
                <span>47</span>
              </div>
              {copy.chaosNotes.map(([app, text, time], index) => (
                <div className="chaos-note" key={text} style={{ ["--tilt" as string]: `${index % 2 === 0 ? -1.4 : 1.6}deg` }}>
                  <b>{app}</b>
                  <p>{text}</p>
                  <em>{time}</em>
                </div>
              ))}
            </div>
          </article>
          <article className="calm">
            <p className="micro">{copy.wantTitle}</p>
            <div className="calm-sheet">
              <p className="eink-kicker">{copy.morning}</p>
              <h3>Kindle Letter</h3>
              <p className="eink-meta">{dateLabel} · {heroStories.length} {copy.stories} · {totalMinutes(heroStories)} {copy.min}</p>
              <ol>
                {heroStories.slice(0, 5).map((story, index) => (
                  <li key={story.id}>
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    {story.title}
                  </li>
                ))}
              </ol>
            </div>
            <p className="calm-note">{copy.wantItems.join(" · ")}</p>
          </article>
        </div>
        <div className="trust-row">
          {copy.trust.map(([title, body], index) => (
            <article key={title}>
              <span>0{index + 1}</span>
              <h3>{title}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="studio" id="studio">
        <div className="section-head">
          <p className="micro">{copy.demoKicker}</p>
          <h2>{copy.demoTitle}</h2>
          <p className="studio-lead">{copy.demoLead}</p>
        </div>
        <div className="studio-grid">
          <div className="studio-deck">
            <p className="micro">{copy.deviceLabel}</p>
            <div className="pills" role="tablist" aria-label={copy.deviceLabel}>
              {(["kindle", "kobo", "xteink"] as ReaderDevice[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={device === item}
                  data-on={device === item}
                  onClick={() => setDevice(item)}
                >
                  {item === "kindle" ? "Kindle" : item === "kobo" ? "Kobo" : "Xteink"}
                </button>
              ))}
            </div>
            <p className="device-badge">{device === "kindle" ? copy.kindleBadge : device === "kobo" ? copy.koboBadge : copy.xteinkBadge}</p>
            <p className="micro">{copy.sourcesLabel}</p>
            <div className="pills">
              {SOURCE_PILLS.map((source) => (
                <button key={source} type="button" data-on={sources.includes(source)} onClick={() => toggleSource(source)}>
                  {sourceLabel(source)}
                </button>
              ))}
            </div>
            <p className="micro">{copy.editionsLabel}</p>
            <div className="pills">
              {EDITIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  data-on={editionId === item.id}
                  onClick={() => {
                    setEditionId(item.id);
                    setView("front");
                    setOpenId(null);
                  }}
                >
                  {item.name[locale]}
                </button>
              ))}
            </div>
            <div className="studio-split">
              <div>
                <p className="micro">{copy.budget}</p>
                <div className="pills">
                  {([15, 30, 45] as Budget[]).map((value) => (
                    <button key={value} type="button" data-on={budget === value} onClick={() => { setBudget(value); setView("front"); }}>
                      {value} {copy.min}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="micro">{copy.language}</p>
                <div className="pills">
                  {([["en", "EN"], ["pt", "PT-BR"], ["both", copy.both]] as const).map(([value, label]) => (
                    <button key={value} type="button" data-on={lang === value} onClick={() => { setLang(value); setView("front"); }}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="meter" aria-live="polite">
              <div>
                <b>{scanned}</b>
                <span>{copy.scanned}</span>
              </div>
              <i aria-hidden="true" />
              <div>
                <b>{filtered}</b>
                <span>{copy.filtered}</span>
              </div>
              <i aria-hidden="true" />
              <div>
                <b>{kept}</b>
                <span>{kept === 1 ? copy.story : copy.kept} · {totalMinutes(stories)} {copy.min}</span>
              </div>
            </div>
          </div>
          <KindleFrame
            device={device}
            dateLabel={dateLabel}
            editionName={edition.name[locale]}
            stories={stories}
            view={view}
            openId={openId}
            onView={setView}
            onOpen={(id) => {
              setOpenId(id);
              setView("article");
            }}
            labels={labels}
          />
        </div>
      </section>

      <section className="how-paper" id="how">
        <div className="section-head">
          <p className="micro">{copy.navHow}</p>
          <h2>{copy.howTitle}</h2>
        </div>
        <ol className="how-steps">
          {copy.steps.map(([title, body], index) => (
            <li key={title}>
              <span>0{index + 1}</span>
              <h3>{title}</h3>
              <p>{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="manifesto-porch" id="manifesto">
        <Image
          src="/images/morning-porch.jpg"
          alt={copy.porchAlt}
          fill
          sizes="100vw"
          className="porch-photo"
        />
        <div className="porch-scrim" aria-hidden="true" />
        <div className="manifesto-spread">
          <p className="micro">{copy.manifestoKicker.replace(/\.$/, "")}<span>.</span></p>
          <h2>{copy.manifestoTitle}</h2>
          <blockquote>{copy.manifesto}</blockquote>
          {manifestoOpen ? <p>{copy.manifestoMore}</p> : null}
          <button type="button" onClick={() => setManifestoOpen((value) => !value)}>
            {manifestoOpen ? copy.readLess : copy.readMore}
          </button>
        </div>
      </section>

      <section className="pricing-paper" id="pricing">
        <div className="section-head">
          <h2>{copy.pricingTitle}</h2>
          <p>{copy.pricingLead}</p>
        </div>
        <div className="billing">
          <button type="button" data-on={!annual} onClick={() => setAnnual(false)}>{copy.monthly}</button>
          <button type="button" data-on={annual} onClick={() => setAnnual(true)}>{copy.annual}</button>
          <span>{copy.annualNote}</span>
        </div>
        <div className="price-pair">
          <article className="plan free">
            <p className="micro">{copy.freeName}</p>
            <p className="amount">{copy.freePrice}</p>
            <p>{copy.freeDetail}</p>
            <ul>
              {copy.freeFeatures.map((item) => <li key={item}>{item}</li>)}
            </ul>
            <Link href="/login" className="ghost">{copy.chooseFree}</Link>
          </article>
          <article className="plan pro">
            <p className="badge">{copy.proBadge}</p>
            <p className="micro">{copy.proName}</p>
            <p className="amount">{annual ? copy.proYear : copy.proMonth}<small>{annual ? copy.perYear : copy.perMonth}</small></p>
            <p>{copy.proDetail}</p>
            <ul>
              {copy.proFeatures.map((item) => <li key={item}>{item}</li>)}
            </ul>
            <Link href="/login" className="cta">{copy.choosePro}</Link>
          </article>
        </div>
        <ul className="trust-badges">
          {copy.trustBadges.map((item) => <li key={item}>{item}</li>)}
        </ul>
        <button type="button" className="textish" onClick={() => setCompare(true)}>{copy.compare}</button>
        <div className="faq-block">
          <h2>{copy.faqTitle}</h2>
          {copy.faqs.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="close-ink">
        <div className="close-copy">
          <h2>{copy.closeTitle}</h2>
          <p>{copy.closeLead}</p>
          <Link href="/login" className="cta">{copy.closeCta}</Link>
        </div>
        <div className="close-peek" aria-hidden="true">
          <KindleFrame
            device="kindle"
            dateLabel={dateLabel}
            editionName={edition.name[locale]}
            stories={heroStories}
            view="cover"
            openId={null}
            onView={() => undefined}
            onOpen={() => undefined}
            labels={labels}
            compact
          />
        </div>
      </section>

      <p className="landing-disclaimer">{locale === "pt-BR" ? "Kindle Letter não é afiliado à Amazon. Kindle é marca da Amazon.com, Inc. ou de suas afiliadas." : "Kindle Letter is not affiliated with Amazon. Kindle is a trademark of Amazon.com, Inc. or its affiliates."}</p>

      {compare ? (
        <div className="modal-backdrop" onClick={() => setCompare(false)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="compare-title" onClick={(event) => event.stopPropagation()}>
            <div className="modal-head">
              <h2 id="compare-title">{copy.compareTitle}</h2>
              <button type="button" onClick={() => setCompare(false)}>{copy.close}</button>
            </div>
            <table>
              <thead>
                <tr><th /><th>{copy.freeName}</th><th>{copy.proName}</th></tr>
              </thead>
              <tbody>
                {copy.rows.map((row) => (
                  <tr key={row[0]}><th>{row[0]}</th><td>{row[1]}</td><td>{row[2]}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}
