"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Links in the site header. Add the attorney directory here when it exists. */
const NAV = [
  { href: "/templates", label: "Document templates" },
  { href: "/mutual-nda", label: "Mutual NDA creator" },
];

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="site-header no-print">
      <div className="site-header-inner">
        <Link href="/" className="brand">
          Nearly Binding
        </Link>
        <nav aria-label="Main">
          {NAV.map(({ href, label }) => {
            const current = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link key={href} href={href} aria-current={current ? "page" : undefined}>
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
