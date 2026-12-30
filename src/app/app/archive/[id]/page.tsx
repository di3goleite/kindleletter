import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { articles, editionArticles, editions } from "@/lib/db/schema";
import { FeedbackButtons } from "./FeedbackButtons";

export default async function EditionPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return null;
  const { id } = await params;
  const [edition] = await db.select().from(editions).where(and(eq(editions.id, id), eq(editions.userId, user.id)));
  if (!edition) notFound();
  const rows = await db
    .select({
      id: editionArticles.id,
      articleId: editionArticles.articleId,
      why: editionArticles.why,
      section: editionArticles.section,
      feedback: editionArticles.feedback,
      title: articles.title,
      source: articles.source,
      summary: articles.summary,
      url: articles.url,
    })
    .from(editionArticles)
    .innerJoin(articles, eq(articles.id, editionArticles.articleId))
    .where(eq(editionArticles.editionId, edition.id));

  return (
    <main>
      <p className="kicker">No. {edition.editionNumber}</p>
      <h1 className="mt-2 text-4xl">{edition.title}</h1>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <a className="btn" href={`/api/editions/${edition.id}/download`}>
          {user.locale === "pt-BR" ? "Baixar EPUB" : "Download EPUB"}
        </a>
        <a className="btn btn-ghost" href={`/api/editions/${edition.id}/download?format=kepub`}>
          {user.locale === "pt-BR" ? "Baixar KEPUB (Kobo)" : "Download KEPUB (for Kobo)"}
        </a>
      </div>
      <div className="mt-6 space-y-4">
        {rows.map((row) => (
          <article key={row.id} className="card">
            <p className="kicker">{row.section}</p>
            <h2 className="serif mt-1 text-2xl">{row.title}</h2>
            <p className="text-sm text-[var(--ink-soft)]">{row.source}</p>
            <p className="mt-2 italic">{row.why}</p>
            <p className="mt-2">{row.summary}</p>
            <a className="mt-2 inline-block text-sm underline" href={row.url} target="_blank" rel="noreferrer">
              {user.locale === "pt-BR" ? "Original" : "Original"}
            </a>
            <FeedbackButtons editionId={edition.id} articleId={row.articleId} current={row.feedback} locale={user.locale} />
          </article>
        ))}
      </div>
    </main>
  );
}
