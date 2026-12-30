import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { savedItems } from "@/lib/db/schema";
import { newId } from "@/lib/ids";

export default async function SavePage({
  searchParams,
}: {
  searchParams: Promise<{ url?: string; title?: string }>;
}) {
  const user = await getCurrentUser();
  const params = await searchParams;
  if (!user) redirect(`/login?next=/save?url=${encodeURIComponent(params.url || "")}`);
  if (params.url) {
    await db.insert(savedItems).values({
      id: newId(),
      userId: user.id,
      url: params.url,
      title: params.title,
    });
  }
  return (
    <main className="mx-auto max-w-md px-5 py-16">
      <h1 className="text-4xl">{user.locale === "pt-BR" ? "Guardado para a próxima edição" : "Saved for the next edition"}</h1>
      <p className="mt-3 break-all text-sm">{params.url}</p>
      <a className="btn mt-6" href="/app">{user.locale === "pt-BR" ? "Voltar" : "Back"}</a>
    </main>
  );
}
