import type { Metadata } from "next";
import { Figtree, Newsreader } from "next/font/google";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";
import "./globals.css";

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Kindle Letter",
  description: "A calm morning paper on your Kindle, Kobo, or Xteink, picked for you.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Kindle Letter" },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const copy = t(locale);
  return (
    <html lang={locale} className={`${newsreader.variable} ${figtree.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <div className="flex-1">{children}</div>
        <footer className="px-5 py-8 text-center footer-note">
          {copy.disclaimer}
        </footer>
      </body>
    </html>
  );
}
