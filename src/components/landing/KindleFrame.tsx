"use client";

import type { Story } from "@/lib/landing";

export type KindleView = "cover" | "front" | "article";
export type ReaderDevice = "kindle" | "kobo" | "xteink";

const DEVICE_MARK: Record<ReaderDevice, string> = {
  kindle: "kindle",
  kobo: "kobo",
  xteink: "xteink",
};

export function KindleFrame({
  dateLabel,
  editionName,
  stories,
  view,
  openId,
  onView,
  onOpen,
  labels,
  compact = false,
  device = "kindle",
}: {
  dateLabel: string;
  editionName: string;
  stories: Story[];
  view: KindleView;
  openId: string | null;
  onView: (view: KindleView) => void;
  onOpen: (id: string) => void;
  labels: {
    stories: string;
    story: string;
    min: string;
    why: string;
    takeaways: string;
    scan: string;
    cover: string;
    front: string;
    article: string;
    morning: string;
  };
  compact?: boolean;
  device?: ReaderDevice;
}) {
  const open = stories.find((story) => story.id === openId) ?? stories[0] ?? null;
  const minutes = stories.reduce((sum, story) => sum + story.minutes, 0);
  const countLabel = stories.length === 1 ? labels.story : labels.stories;

  return (
    <div className={compact ? "pw pw-compact" : "pw"} data-device={device}>
      <div className="pw-aura" aria-hidden="true" />
      <div className="pw-cast" aria-hidden="true" />
      <div className="pw-chassis">
        {device === "kindle" ? <span className="pw-power" aria-hidden="true" /> : null}
        {device === "kobo" ? (
          <span className="kobo-grip" aria-hidden="true">
            <i />
            <i />
          </span>
        ) : null}
        {device === "xteink" ? <span className="xteink-key" aria-hidden="true" /> : null}
        <div className="pw-rim">
          <div className="pw-glass">
            <div className="eink" key={`${device}-${view}-${editionName}-${open?.id ?? "none"}-${stories.map((story) => story.id).join()}`}>
              {view === "cover" ? (
                <div className="eink-cover">
                  <p className="eink-kicker">{labels.morning}</p>
                  <div className="eink-rule" />
                  <h3>Kindle Letter</h3>
                  <p className="eink-deck">{editionName}</p>
                  <div className="eink-rule" />
                  <p className="eink-meta">{dateLabel} · No. 12</p>
                  <p className="eink-meta">
                    {stories.length} {countLabel} · ~{minutes} {labels.min}
                  </p>
                  <ol className="eink-cover-list">
                    {stories.map((story, index) => (
                      <li key={story.id}>
                        <button type="button" onClick={() => onOpen(story.id)}>
                          <span>{String(index + 1).padStart(2, "0")}</span>
                          {story.title}
                        </button>
                      </li>
                    ))}
                  </ol>
                </div>
              ) : null}
              {view === "front" ? (
                <div>
                  <div className="eink-mast">
                    <p className="eink-kicker">{editionName}</p>
                    <p className="eink-brand">Kindle Letter</p>
                    <p className="eink-meta">
                      {dateLabel} · {stories.length} {countLabel} · ~{minutes} {labels.min}
                    </p>
                  </div>
                  <ol className="eink-list">
                    {stories.map((story, index) => (
                      <li key={story.id}>
                        <button type="button" onClick={() => onOpen(story.id)}>
                          <span className="eink-kicker">{story.section}</span>
                          <strong>
                            {index + 1}. {story.title}
                          </strong>
                          <span className="eink-meta">
                            {story.source} · {story.minutes} {labels.min}
                          </span>
                          <span className="eink-why">{story.why}</span>
                        </button>
                      </li>
                    ))}
                  </ol>
                </div>
              ) : null}
              {view === "article" && open ? (
                <article className="eink-article">
                  <button type="button" className="eink-back" onClick={() => onView("front")}>
                    ← {labels.front}
                  </button>
                  <p className="eink-kicker">{open.section}</p>
                  <h3>{open.title}</h3>
                  <p className="eink-meta">
                    {open.source} · {open.minutes} {labels.min}
                  </p>
                  <p className="eink-callout">
                    <span>{labels.why}</span>
                    {open.why}
                  </p>
                  <Chart points={open.chart} />
                  {open.body.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                  <p className="eink-kicker">{labels.takeaways}</p>
                  <ol>
                    {open.takeaways.map((item, index) => (
                      <li key={item}>
                        <b>{index + 1}</b>
                        {item}
                      </li>
                    ))}
                  </ol>
                  <div className="eink-qr" aria-hidden="true">
                    <QrMark />
                  </div>
                  <p className="eink-meta">{labels.scan}</p>
                </article>
              ) : null}
            </div>
          </div>
        </div>
        <div className="pw-chin">
          <span>{DEVICE_MARK[device]}</span>
        </div>
      </div>
      {compact ? null : (
        <div className="pw-tabs" role="tablist" aria-label={labels.front}>
          {(["cover", "front", "article"] as KindleView[]).map((item) => (
            <button key={item} type="button" role="tab" aria-selected={view === item} data-on={view === item} onClick={() => onView(item)}>
              {item === "cover" ? labels.cover : item === "front" ? labels.front : labels.article}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Chart({ points }: { points: { label: string; value: number }[] }) {
  const max = Math.max(...points.map((point) => point.value), 1);
  return (
    <figure className="eink-chart">
      <figcaption>Index</figcaption>
      <div>
        {points.map((point) => (
          <div key={point.label}>
            <span style={{ height: `${Math.max(12, Math.round((point.value / max) * 64))}px` }} />
            <em>{point.label}</em>
            <b>{point.value}</b>
          </div>
        ))}
      </div>
    </figure>
  );
}

function QrMark() {
  const cells = [
    1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1,
    1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1,
    1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1,
    1, 0, 0, 0, 1, 0, 1, 1, 1, 0, 0, 0, 1,
    1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1,
    0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0,
    1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0,
    0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1,
    1, 1, 0, 1, 1, 1, 0, 1, 0, 0, 1, 0, 1,
    1, 0, 0, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0,
    1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1,
    1, 0, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1,
    1, 1, 1, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0,
  ];
  return (
    <svg viewBox="0 0 13 13" width="72" height="72" role="img">
      <rect width="13" height="13" fill="#f3ebdd" />
      {cells.map((on, index) => (on ? <rect key={index} x={index % 13} y={Math.floor(index / 13)} width="1" height="1" fill="#1a1814" /> : null))}
    </svg>
  );
}
