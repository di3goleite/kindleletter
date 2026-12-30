import { cookies } from "next/headers";

export async function POST(request: Request) {
  const body = (await request.json()) as { locale?: string };
  const locale = body.locale === "pt-BR" ? "pt-BR" : "en";
  const store = await cookies();
  store.set("kl_locale", locale, { path: "/", maxAge: 60 * 60 * 24 * 365 });
  return Response.json({ ok: true, locale });
}
