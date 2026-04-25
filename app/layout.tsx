import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "GuardReady — ABST Exam Prep",
  description:
    "GuardReady helps Alberta security guard students master the Alberta Basic Security Training exam, with language scaffolding for ESL learners.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:bg-white focus:px-3 focus:py-2 focus:rounded focus:shadow"
        >
          Skip to main content
        </a>
        <header className="no-print border-b border-[var(--border)] bg-[var(--surface)]">
          <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between">
            <Link href="/" className="font-semibold text-lg tracking-tight">
              <span aria-hidden>🛡️ </span>GuardReady
            </Link>
            <nav aria-label="Primary" className="flex gap-4 text-sm">
              <Link className="hover:underline" href="/">Home</Link>
              <Link className="hover:underline" href="/scenarios/radio">Radio Scenario</Link>
              <Link className="hover:underline" href="/scenarios/witness">Witness Scenario</Link>
              <Link className="hover:underline" href="/report">Incident Report</Link>
            </nav>
          </div>
        </header>
        <main id="main" className="flex-1 mx-auto w-full max-w-6xl px-4 py-8">
          {children}
        </main>
        <footer className="no-print border-t border-[var(--border)] py-4 text-xs text-center text-slate-500">
          GuardReady — Built for AWS DevCon · Alberta Basic Security Training prep
        </footer>
      </body>
    </html>
  );
}
