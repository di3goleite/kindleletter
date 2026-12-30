"use client";

import { useState } from "react";

export function FeedbackButtons({
  editionId,
  articleId,
  current,
  locale,
}: {
  editionId: string;
  articleId: string;
  current: string | null;
  locale: string;
}) {
  const [vote, setVote] = useState(current);
  const pt = locale === "pt-BR";
  async function send(next: "up" | "down") {
    setVote(next);
    await fetch("/api/feedback", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ editionId, articleId, vote: next }),
    });
  }
  return (
    <div className="mt-3 flex gap-2">
      <button className="chip" data-on={vote === "up"} onClick={() => send("up")}>{pt ? "Mais assim" : "More like this"}</button>
      <button className="chip" data-on={vote === "down"} onClick={() => send("down")}>{pt ? "Menos assim" : "Less like this"}</button>
    </div>
  );
}
