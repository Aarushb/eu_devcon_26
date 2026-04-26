import type { Metadata } from "next";
import { Lato, Geist_Mono } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import "./globals.css";
import { DefineOnSelect } from "@/components/DefineOnSelect";

const lato = Lato({
  variable: "--font-lato",
  subsets: ["latin"],
  weight: ["400", "700", "900"],
});
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "GuardReady — ABST Exam Prep",
  description:
    "GuardReady helps Alberta security guard students master the Alberta Basic Security Training exam.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${lato.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:bg-white focus:px-3 focus:py-2 focus:rounded focus:shadow"
        >
          Skip to main content
        </a>

        {/* Signature bar */}
        <div aria-hidden className="h-0.5 bg-[var(--signature-red)] w-full" />

        <header className="no-print bg-white border-b border-[var(--border)]">
          <div className="mx-auto max-w-6xl px-4 py-5 flex items-center justify-between gap-4">
            <Link href="/" className="flex items-center gap-3 no-underline">
              <Image
                src="/static/images/guardready-logo-transparent.png"
                alt=""
                aria-hidden="true"
                width={56}
                height={56}
                className="size-14 shrink-0 object-contain"
              />
              <div className="leading-tight">
                <div className="text-2xl font-black text-[var(--foreground)] tracking-tight">
                  GuardReady
                </div>
                <div className="text-sm text-[var(--foreground)]">
                  Alberta Basic Security Training
                </div>
              </div>
            </Link>
            <span className="text-sm text-[var(--foreground)] hidden lg:block whitespace-nowrap text-right">
              An exam preparation tool for Alberta security guard students
            </span>
          </div>
        </header>

        {/* Primary nav strip */}
        <nav
          aria-label="Primary"
          className="no-print bg-[var(--primary)] text-white"
        >
          <div className="mx-auto max-w-6xl px-4 flex flex-wrap">
            <NavLink href="/">Dashboard</NavLink>
            <NavLink href="/scenarios/radio">Radio scenario</NavLink>
            <NavLink href="/scenarios/witness">Witness scenario</NavLink>
            <NavLink href="/report">Incident report</NavLink>
          </div>
        </nav>

        <main id="main" className="flex-1 mx-auto w-full max-w-6xl px-4 py-8">
          {children}
        </main>

        <DefineOnSelect />

        {/* Two-tier footer in Canada.ca style */}
        <footer className="no-print mt-12">
          <div className="bg-[var(--primary-dark)] text-white">
            <div className="mx-auto max-w-6xl px-4 py-8 grid sm:grid-cols-3 gap-6 text-sm">
              <div>
                <h2 className="!text-base font-bold !mb-2 text-white border-0 p-0">About</h2>
                <ul className="space-y-1 list-none p-0">
                  <li>
                    <Link href="/" className="!text-white hover:!text-white hover:underline">
                      What is GuardReady
                    </Link>
                  </li>
                  <li>
                    <a
                      href="https://github.com/anthropics/claude-code/issues"
                      className="!text-white hover:!text-white hover:underline"
                    >
                      Report a problem
                    </a>
                  </li>
                </ul>
              </div>
              <div>
                <h2 className="!text-base font-bold !mb-2 text-white border-0 p-0">Practice</h2>
                <ul className="space-y-1 list-none p-0">
                  <li>
                    <Link href="/scenarios/radio" className="!text-white hover:!text-white hover:underline">
                      Radio scenario
                    </Link>
                  </li>
                  <li>
                    <Link href="/scenarios/witness" className="!text-white hover:!text-white hover:underline">
                      Witness scenario
                    </Link>
                  </li>
                  <li>
                    <Link href="/report" className="!text-white hover:!text-white hover:underline">
                      Incident report
                    </Link>
                  </li>
                </ul>
              </div>
              <div>
                <h2 className="!text-base font-bold !mb-2 text-white border-0 p-0">About this site</h2>
                <p className="text-white">
                  1st place at AWS DevCon (Edmonton Unlimited, 2026). Helps Alberta
                  security guard students prepare for the ABST exam.
                </p>
              </div>
            </div>
          </div>
          <div className="bg-[var(--surface-muted)]">
            <div className="mx-auto max-w-6xl px-4 py-4 flex flex-wrap items-center justify-between gap-3 text-sm">
              <p className="text-[var(--foreground)]">
                GuardReady is not affiliated with the Government of Alberta.
              </p>
              <Image
                src="/static/images/guardready-logo-transparent.png"
                alt="GuardReady"
                width={32}
                height={32}
                className="size-8 object-contain"
              />
            </div>
          </div>
          <div aria-hidden className="h-0.5 bg-[var(--signature-red)] w-full" />
        </footer>
      </body>
    </html>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="px-4 py-3 text-sm font-bold !text-white hover:!text-white no-underline border-l border-r border-transparent hover:bg-[var(--primary-dark)] focus-visible:bg-[var(--primary-dark)]"
    >
      {children}
    </Link>
  );
}
