import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { editions } from "@/lib/db/schema";
import { t } from "@/lib/i18n";
import { DashboardActions } from "./DashboardActions";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const copy = t(user.locale === "pt-BR" ? "pt-BR" : "en");
  const [latest] = await db
    .select()
    .from(editions)
    .where(eq(editions.userId, user.id))
    .orderBy(desc(editions.createdAt))
    .limit(1);

  return (
    <main>
      <p className="kicker">{copy.dashboard}</p>
      <h1 className="mt-2 text-4xl">{latest ? latest.title : user.locale === "pt-BR" ? "Nenhuma edição ainda" : "No edition yet"}</h1>
      {latest ? (
        <div className="card mt-5">
          <p className="text-sm text-[var(--ink-soft)]">{latest.readingMinutes} min · {latest.sendStatus}</p>
          <div className="preview mt-4" dangerouslySetInnerHTML={{ __html: latest.previewHtml || "" }} />
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <a className="btn" href={`/api/editions/${latest.id}/download`}>{copy.download}</a>
            <a className="btn btn-ghost" href={`/api/editions/${latest.id}/download?format=kepub`}>{copy.downloadKepub}</a>
            <Link className="btn btn-ghost" href={`/app/archive/${latest.id}`}>{copy.preview}</Link>
          </div>
        </div>
      ) : (
        <p className="mt-4 text-[var(--ink-soft)]">
          {user.locale === "pt-BR" ? "Gere a primeira edição agora ou espere o horário marcado." : "Generate the first edition now, or wait for the scheduled hour."}
        </p>
      )}
      <DashboardActions locale={user.locale} hasEdition={Boolean(latest)} editionId={latest?.id} />
    </main>
  );
}
