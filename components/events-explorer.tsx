import type { ReactNode } from "react";
import { parseEventQuery, toURLSearchParams } from "@/lib/events/query";
import { EventsError, type EventQuery } from "@/lib/events/types";
import { ActiveFilterSummary } from "./active-filter-summary";
import { CategoryNavigation } from "./category-navigation";
import { EventResults } from "./event-results";
import { FeedErrorState } from "./feed-states";

interface EventsExplorerProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/**
 * All controls are URL-driven and render with the results in the initial HTML
 * so filtering and pagination also work with JavaScript disabled.
 */
export async function EventsExplorer({ searchParams }: EventsExplorerProps): Promise<ReactNode> {
  const params = await searchParams;

  let query: EventQuery;
  try {
    query = parseEventQuery(toURLSearchParams(params));
  } catch (error) {
    if (error instanceof EventsError) {
      return <FeedErrorState error={error} />;
    }
    throw error;
  }

  return (
    <div className="space-y-3 sm:space-y-4 lg:space-y-5">
      <ActiveFilterSummary query={query} />
      <CategoryNavigation query={query} />
      <EventResults query={query} />
    </div>
  );
}
