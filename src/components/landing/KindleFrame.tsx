"use client";

import type { Story } from "@/lib/landing";

export function KindleFrame({
  dateLabel,
  editionName,
  stories,
  openId,
  onOpen,
  onBack,
  labels,
}: {
  dateLabel: string;
  editionName: string;
  stories: Story[];
  openId: string | null;
  onOpen: (id: string) => void;
  onBack: () => void;
  labels: {
    stories: string;
    story: string;
    min: string;
    back: string;
    why: string;
    takeaways: string;
    scan: string;
  };
}) {
  const open = stories.find((story) => story.id === openId) ?? null;
  const minutes = stories.reduce((sum, story) => sum + story.minutes, 0);
  const countLabel = stories.length === 1 ? labels.story : labels.stories;

  return (
    <div className="kindle-device">
      <div className="kindle-bezel">
        <div className="kindle-screen" key={`${editionName}-${open?.id ?? "front"}-${stories.map((s) => s.id).join("-")}`}>
          {open ? (
            <article className="kindle-article">
              <button type="button" className="kindle-back" onClick={onBack}>
                ← {labels.back}
              </button>
              <p className="kindle-kicker">{open.section}</p>
              <h3>{open.title}</h3>
              <p className="kindle-meta">
                {open.source} · {open.minutes} {labels.min}
              </p>
              <p className="kindle-why">{open.why}</p>
              <Chart points={open.chart} />
              {open.body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              <p className="kindle-kicker">{labels.takeaways}</p>
              <ol>
                {open.takeaways.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ol>
              <div className="kindle-qr" aria-hidden="true">
                <QrMark />
              </div>
              <p className="kindle-meta">{labels.scan}</p>
            </article>
          ) : (
            <div>
              <div className="kindle-mast">
                <p className="kindle-kicker">{editionName}</p>
                <p className="kindle-brand">Kindle Letter</p>
                <p className="kindle-meta">
                  {dateLabel} · {stories.length} {countLabel} · ~{minutes} {labels.min}
                </p>
              </div>
              <ol className="kindle-list">
                {stories.map((story, index) => (
                  <li key={story.id}>
                    <button type="button" onClick={() => onOpen(story.id)}>
                      <span className="kindle-kicker">{story.section}</span>
                      <strong>
                        {index + 1}. {story.title}
                      </strong>
                      <span className="kindle-meta">
                        {story.source} · {story.minutes} {labels.min}
                      </span>
                      <span className="kindle-why">{story.why}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Chart({ points }: { points: { label: string; value: number }[] }) {
  return (
    <div className="kindle-chart" aria-hidden="true">
      {points.map((point) => (
        <div key={point.label} className="kindle-bar">
          <span style={{ height: `${Math.max(8, Math.round(point.value * 0.72))}px` }} />
          <em>{point.label}</em>
        </div>
      ))}
    </div>
  );
}

function QrMark() {
  const cells = [
    1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 1, 0, 1, 1,
    0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 1, 1,
  ];
  return (
    <svg viewBox="0 0 9 9" width="72" height="72">
      {cells.map((on, index) =>
        on ? <rect key={index} x={index % 9} y={Math.floor(index / 9)} width="1" height="1" fill="#1c1915" /> : null,
      )}
    </svg>
  );
}
