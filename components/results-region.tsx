import type { ReactNode } from "react";

/** Stable landmark for discovery anchors and result announcements. */
export function ResultsRegion({ children }: { children: ReactNode }) {
  return (
    <section
      id="events"
      aria-labelledby="upcoming-heading"
      aria-busy="false"
      className="scroll-mt-24 space-y-3 sm:space-y-4"
    >
      {children}
    </section>
  );
}
