import { cookies, headers } from "next/headers";
import { detectLocale, type Locale } from "./i18n";

export async function getLocale(): Promise<Locale> {
  const store = await cookies();
  const header = (await headers()).get("accept-language");
  return detectLocale(header, store.get("kl_locale")?.value);
}
