import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Australian Visa Tracker",
  description:
    "Track current and historical processing times for Australian visas.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
