import Link from "next/link";

export function BreadcrumbHome() {
  return (
    <Link
      href="/"
      aria-label="Dashboard"
      title="Dashboard"
      className="inline-flex items-center gap-1 align-middle"
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        aria-hidden
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M2.5 7.5L8 2.5l5.5 5" />
        <path d="M3.5 7v6.5h9V7" />
        <path d="M6.5 13.5V10h3v3.5" />
      </svg>
      <span className="sr-only">Dashboard</span>
    </Link>
  );
}
