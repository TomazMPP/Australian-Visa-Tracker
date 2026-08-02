import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import ThemeToggle from "@/components/ThemeToggle";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

const SITE_URL = "https://australianvisatracker.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Australian Visa Tracker: processing times, updated daily",
    template: "%s | Australian Visa Tracker",
  },
  description:
    "Current and historical processing times for 70 Australian visa subclasses, collected daily from the Department of Home Affairs.",
  alternates: { canonical: "/" },
  openGraph: {
    siteName: "Australian Visa Tracker",
    type: "website",
    url: SITE_URL,
  },
  twitter: { card: "summary_large_image" },
};

const themeInit = `try{var t=localStorage.getItem("theme");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: "Australian Visa Tracker",
            url: SITE_URL,
            description:
              "Current and historical processing times for Australian visas, collected daily from the Department of Home Affairs.",
          }}
        />
      </head>
      <body className={`${geist.variable} ${geistMono.variable} font-sans`}>
        <header className="sticky top-0 z-40 border-b border-hairline bg-page/90 backdrop-blur-sm">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
            <Link
              href="/"
              className="flex items-baseline gap-2 font-semibold tracking-tight text-ink"
            >
              Australian Visa Tracker
              <span className="hidden text-xs font-normal text-ink-3 sm:inline">
                unofficial
              </span>
            </Link>
            <nav className="flex items-center gap-1 text-sm">
              <Link
                href="/compare"
                className="rounded-lg px-3 py-2 text-ink-2 transition-colors hover:bg-surface hover:text-ink"
              >
                Compare
              </Link>
              <Link
                href="/analytics"
                className="rounded-lg px-3 py-2 text-ink-2 transition-colors hover:bg-surface hover:text-ink"
              >
                Analytics
              </Link>
              <a
                href="https://github.com/TomazMPP/Australian-Visa-Tracker"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg px-3 py-2 text-ink-2 transition-colors hover:bg-surface hover:text-ink"
              >
                GitHub
              </a>
              <ThemeToggle />
            </nav>
          </div>
        </header>

        <main className="mx-auto min-h-[70vh] w-full max-w-6xl px-4 py-10 sm:px-6">
          {children}
        </main>

        <footer className="border-t border-hairline">
          <div className="mx-auto max-w-6xl space-y-3 px-4 py-10 text-sm text-ink-2 sm:px-6">
            <p>
              Processing times are collected from the{" "}
              <a
                href="https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-processing-times/global-visa-processing-times"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent-text underline underline-offset-2"
              >
                Department of Home Affairs
              </a>{" "}
              once a day. Figures are indicative: your application can take more
              or less time.
            </p>
            <p className="text-ink-3">
              This is an independent, unofficial project. It is not affiliated
              with the Australian Government.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
