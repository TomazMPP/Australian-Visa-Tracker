import type { Metadata } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import Sidebar from "@/components/Sidebar";
import ThemeToggle from "@/components/ThemeToggle";
import { formatDate } from "@/lib/format";
import { getLastUpdated } from "@/lib/queries";
import { getSidebarGroups } from "@/lib/shell";
import "./globals.css";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });
const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  weight: ["400", "600", "700"],
});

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

const navLink = "rounded-lg px-3 py-2 font-semibold text-ink-2 transition-colors hover:bg-soft hover:text-ink";

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { groups, total } = getSidebarGroups();
  const lastUpdated = getLastUpdated();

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
      <body className={`${figtree.variable} ${bricolage.variable} font-sans`}>
        <div className="lg:flex">
          <Sidebar groups={groups} total={total} />

          <div className="min-w-0 flex-1">
            <header className="mx-auto flex w-full max-w-[1120px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 pt-5 sm:px-8">
              <p className="flex items-center gap-2 text-[13px] text-ink-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/thiings/stamp.webp" alt="" width={26} height={26} className="size-[26px] object-contain" />
                {lastUpdated ? (
                  <span>
                    Updated <b className="font-semibold text-ink">{formatDate(lastUpdated)}</b> from
                    the Department of Home Affairs
                  </span>
                ) : (
                  <span>Data from the Department of Home Affairs</span>
                )}
              </p>
              <nav className="flex items-center gap-1 text-sm">
                <Link href="/compare" className={navLink}>
                  Compare
                </Link>
                <Link href="/analytics" className={navLink}>
                  Analytics
                </Link>
                <a
                  href="https://github.com/TomazMPP/Australian-Visa-Tracker"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={navLink}
                >
                  GitHub
                </a>
                <ThemeToggle />
              </nav>
            </header>

            <main className="mx-auto min-h-[70vh] w-full max-w-[1120px] px-4 py-6 sm:px-8">
              {children}
            </main>

            <footer className="mx-auto w-full max-w-[1120px] space-y-2 px-4 pt-4 pb-12 text-xs leading-relaxed text-ink-3 sm:px-8">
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
                once a day. Figures are indicative: your application can take more or less time.
              </p>
              <p>
                An independent, unofficial project, not affiliated with the Australian Government.
                Illustrations from{" "}
                <a
                  href="https://www.thiings.co"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-2"
                >
                  thiings.co
                </a>
                .
              </p>
            </footer>
          </div>
        </div>
      </body>
    </html>
  );
}
