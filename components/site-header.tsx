import Link from "next/link";
import { Suspense } from "react";
import { HeaderLocationSelector } from "./location-selector";
import { RadarMark } from "./radar-mark";

/**
 * Static shell header. The location control hydrates from the current URL;
 * the fallback is intentionally inert so no-JS users still have one clear
 * location selector in the hero.
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-navy-700/80 bg-navy/90 backdrop-blur-md">
      <div className="mx-auto flex h-[60px] w-full max-w-[var(--container-page)] items-center gap-4 px-4 sm:h-[72px] sm:px-6 lg:px-8">
        <Link href="/" className="group flex shrink-0 items-center gap-2.5 self-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-300">
          <RadarMark className="h-7 w-7 shrink-0 text-indigo transition-transform duration-base group-hover:rotate-45" />
          <span className="flex items-center text-base font-semibold leading-tight tracking-tight text-ice-strong sm:text-lg">
            EventRadar
            <span className="ml-1.5 hidden rounded-full border border-purple/50 bg-purple/15 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-ice-soft sm:inline">
              Nigeria
            </span>
          </span>
        </Link>

        <nav aria-label="Discovery" className="ml-2 hidden items-center self-center gap-1 md:flex">
          <Link
            href="#events"
            className="min-h-11 rounded-lg px-3 text-sm text-ice-soft transition hover:text-ice-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
          >
            Discover
          </Link>
          <Link
            href="#categories"
            className="min-h-11 rounded-lg px-3 text-sm text-ice-soft transition hover:text-ice-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
          >
            Categories
          </Link>
        </nav>

        <div className="ml-auto hidden self-center sm:block">
          <Suspense
            fallback={
              <span className="flex min-h-11 items-center rounded-full border border-navy-700 bg-navy-800/80 px-3 text-sm text-ice-soft">
                All Nigeria
              </span>
            }
          >
            <HeaderLocationSelector />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
