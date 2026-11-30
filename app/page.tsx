import { DiscoverySearch } from "@/components/discovery-search";
import { EventsExplorer } from "@/components/events-explorer";
import { parseEventQuery, toURLSearchParams } from "@/lib/events/query";
import { DEFAULT_PAGE_SIZE, type EventQuery } from "@/lib/events/types";

interface HomePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const FALLBACK_QUERY: EventQuery = {
  keyword: null,
  city: null,
  category: null,
  startDate: null,
  endDate: null,
  page: 1,
  size: DEFAULT_PAGE_SIZE,
};

/**
 * The hero needs the current search values for its integrated form. Invalid
 * queries are handled by the results area, so the hero simply falls back to
 * clean defaults rather than duplicating an error state.
 */
async function heroQuery(searchParams: HomePageProps["searchParams"]): Promise<EventQuery> {
  try {
    return parseEventQuery(toURLSearchParams(await searchParams));
  } catch {
    return FALLBACK_QUERY;
  }
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const query = await heroQuery(searchParams);

  return (
    <>
      <section className="relative border-b border-navy-700/60">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-32 left-1/2 h-64 w-[520px] -translate-x-1/2 rounded-full bg-purple/20 blur-[110px]" />
          <div className="absolute -right-24 top-6 h-56 w-56 rounded-full bg-indigo/15 blur-3xl" />
        </div>
        <div className="relative mx-auto w-full max-w-[var(--container-page)] px-4 pb-4 pt-4 sm:px-6 sm:pb-6 sm:pt-6 lg:px-8 lg:pb-10 lg:pt-9">
          <div className="grid items-end gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,640px)] lg:gap-10">
            <div className="max-w-3xl">
              <h1 className="text-3xl font-semibold tracking-tight text-ice-strong sm:text-4xl">
                Discover what&apos;s happening.
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ice-soft sm:text-base">
                <span className="sm:hidden">
                  Explore upcoming events and communities across Nigeria.
                </span>
                <span className="hidden sm:inline">
                  Explore upcoming events, discover new experiences and connect with communities
                  across Nigeria.
                </span>
              </p>
            </div>
            <div className="w-full max-w-3xl lg:max-w-none">
              <DiscoverySearch query={query} />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full flex-1 max-w-[var(--container-page)] px-4 pb-12 pt-3 sm:px-6 sm:pt-4 lg:px-8 lg:pt-6">
        {/* Query-driven results are part of the initial HTML so they work
            before hydration and with JavaScript disabled. */}
        <EventsExplorer searchParams={searchParams} />
      </section>
    </>
  );
}
