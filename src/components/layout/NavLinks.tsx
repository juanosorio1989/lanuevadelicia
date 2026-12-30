"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { localizedPathname } from "@/i18n/pathname";
import { NAV_ITEMS, type NavLabels } from "./nav-items";

/** Desktop nav; client only to mark the current page with aria-current. */
export function NavLinks({ locale, labels }: { locale: string; labels: NavLabels }) {
  const pathname = localizedPathname(usePathname());
  return (
    <nav aria-label={labels.main} className="hidden flex-1 items-center gap-1 lg:flex">
      {NAV_ITEMS.map((item) => {
        const href = `/${locale}${item.href}/`;
        const xlOnly = "xlOnly" in item;
        const active = pathname === href || pathname === `/${locale}${item.href}`;
        return (
          <Link
            key={item.key}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`${xlOnly ? "hidden xl:inline-flex" : "inline-flex"} min-h-11 items-center rounded-control px-2 text-sm whitespace-nowrap xl:px-3 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-cream-50 ${
              active ? "font-bold underline decoration-mango-400 decoration-[3px] underline-offset-[6px]" : ""
            }`}
          >
            {labels[item.key]}
          </Link>
        );
      })}
    </nav>
  );
}
