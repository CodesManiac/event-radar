import type { ReactNode } from "react";
import { getEvents } from "@/lib/events/service";
import { categoryLabel, findCity } from "@/lib/events/taxonomy";
import { EventsError, type EventQuery, type EventsPage } from "@/lib/events/types";
import { CategoryNavigation } from "./category-navigation";
import { DiscoveryToolbar } from "./discovery-toolbar";
import { EventCard } from "./event-card";
import { EmptyState, FeedErrorState, PartialResultsNotice, UnsupportedLocationState } from "./feed-states";
import { Pagination } from "./pagination";
import { ResultsRegion } from "./results-region";

function countLabel(page: EventsPage, query: EventQuery): string {
  const scope: string[] = [];
  const city = findCity(query.city);
  if (city) scope.push(`in ${city.label}`);
  if (query.category) scope.push(`· ${categoryLabel(query.category)}`);

  const base = page.totalIsExact
    ? `${page.total.toLocaleString("en-NG")} ${page.total === 1 ? "event" : "events"}`
    : page.total === 0
      ? "No confirmed events from the available sources"
      : `${page.total.toLocaleString("en-NG")}+ events from available sources`;

  return scope.length ? `${base} ${scope.join(" ")}` : base;
}

/**
 * Server-rendered result set for one parsed query. Expected service failures
 * degrade to inline states; unexpected errors propagate to the route boundary.
 */
export async function EventResults({ query }: { query: EventQuery }): Promise<ReactNode> {
  const city = findCity(query.city);
  if (query.city && city?.availability === "unsupported") {
    return (
      <ResultsRegion>
        <h2 id="upcoming-heading" className="sr-only">Upcoming events</h2>
        <UnsupportedLocationState cityId={query.city} />
      </ResultsRegion>
    );
  }

  let page: EventsPage;
  try {
    page = await getEvents(query);
  } catch (error) {
    if (error instanceof EventsError) {
      return (
        <ResultsRegion>
          <h2 id="upcoming-heading" className="sr-only">Upcoming events</h2>
          <FeedErrorState error={error} query={query} />
        </ResultsRegion>
      );
    }
    throw error;
  }

  const degraded = page.sources.filter((source) => source.state !== "ok");
  const toolbar = <DiscoveryToolbar query={query} countLabel={countLabel(page, query)} />;

  if (page.events.length === 0) {
    return (
      <ResultsRegion>
        {toolbar}
        {degraded.length > 0 ? <PartialResultsNotice sources={degraded} /> : null}
        <EmptyState query={query} />
      </ResultsRegion>
    );
  }

  return (
    <ResultsRegion>
      {degraded.length > 0 ? <PartialResultsNotice sources={degraded} /> : null}
      {toolbar}
      <div className="event-results-grid grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {page.events.map((event) => (
          <EventCard key={event.id} event={event} />
        ))}
      </div>
      <Pagination query={query} page={page} />
    </ResultsRegion>
  );
}

/** Kept for callers that want the category rail alongside a result set. */
export { CategoryNavigation };
