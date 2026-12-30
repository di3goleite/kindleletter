import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { editions } from "@/lib/db/schema";

export default async function ArchivePage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const rows = await db.select().from(editions).where(eq(editions.userId, user.id)).orderBy(desc(editions.createdAt));
  return (
    <main>
      <h1 className="text-4xl">{user.locale === "pt-BR" ? "Arquivo" : "Archive"}</h1>
      <ul className="mt-5 space-y-3">
        {rows.map((edition) => (
          <li key={edition.id} className="card">
            <Link href={`/app/archive/${edition.id}`} className="serif text-xl">{edition.title}</Link>
            <p className="text-sm text-[var(--ink-soft)]">{edition.readingMinutes} min · {edition.sendStatus}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
