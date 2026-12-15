/**
 * AI-USAGE: assisted
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Geist, Geist_Mono } from "next/font/google";
import Header from "../components/header/Header";
import { t } from "../i18n/en";
import { THEME_COOKIE } from "../components/header/theme";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Tenang — calm claims",
  description: "Report a car accident or a home incident and always know who holds your claim. Demo app, fictional data.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Theme is remembered in a cookie so the server renders the right class: no flash. Light is the default.
  const dark = (await cookies()).get(THEME_COOKIE)?.value === "dark";
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased${dark ? " dark" : ""}`}
    >
      <body className="min-h-full flex flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded-lg focus:bg-card focus:px-3 focus:py-2">
          Skip to content
        </a>
        <Header />
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
          {children}
        </main>
        <footer className="border-t border-line px-4 py-4 text-center text-sm text-muted">{t("legal.fakeData")}</footer>
      </body>
    </html>
  );
}
