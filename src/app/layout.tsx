import type { Metadata } from "next";
import { Instrument_Serif, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";
import "./globals.css";

const instrument = Instrument_Serif({
  variable: "--font-newsreader",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-figtree",
  subsets: ["latin"],
});

const mono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Kindle Letter",
  description: "A calm morning paper on your Kindle, picked for you.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Kindle Letter" },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const copy = t(locale);
  return (
    <html lang={locale} className={`${instrument.variable} ${jakarta.variable} ${mono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <div className="flex-1">{children}</div>
        <footer className="px-5 py-8 text-center footer-note">
          {copy.disclaimer}
        </footer>
      </body>
    </html>
  );
}
