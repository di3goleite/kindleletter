import { redirect } from "next/navigation";

export default async function SharePage({
  searchParams,
}: {
  searchParams: Promise<{ url?: string; text?: string; title?: string }>;
}) {
  const params = await searchParams;
  const url = params.url || params.text || "";
  redirect(`/save?url=${encodeURIComponent(url)}&title=${encodeURIComponent(params.title || "")}`);
}
