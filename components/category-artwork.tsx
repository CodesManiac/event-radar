import type { CSSProperties } from "react";
import type { EventCategory } from "@/lib/events/types";
import { CategoryIcon } from "./category-icon";

/**
 * Decorative, category-specific card artwork. It is deliberately abstract:
 * no photo, venue, date or organizer is implied when a provider image is absent.
 */
const ACCENTS: Record<EventCategory, string> = {
  music: "#a51cd5",
  sports: "#6a68f6",
  "arts-entertainment": "#c06be8",
  business: "#8e05c2",
  education: "#9b9aff",
  technology: "#6a68f6",
  workshops: "#a51cd5",
  community: "#7f8cff",
  other: "#9b9aff",
};

function Motif({ category }: { category: EventCategory }) {
  switch (category) {
    case "music":
      return (
        <>
          <path d="M35 86V42l50-10v44" />
          <circle cx="28" cy="86" r="8" />
          <circle cx="78" cy="76" r="8" />
          <path d="M85 32h10M85 40h10M85 48h10" opacity="0.6" />
        </>
      );
    case "sports":
      return (
        <>
          <path d="M24 82h72M32 82c0-18 13-32 28-32s28 14 28 32" />
          <path d="M60 50V32M48 32h24M54 24h12" />
          <circle cx="60" cy="70" r="7" />
        </>
      );
    case "arts-entertainment":
      return (
        <>
          <rect x="24" y="30" width="72" height="52" rx="7" />
          <path d="M48 30v52M72 30v52M24 47h24M72 47h24M24 65h24M72 65h24" opacity="0.75" />
        </>
      );
    case "business":
      return (
        <>
          <path d="M22 84h76M30 84V58h14v26M50 84V46h14v38M70 84V64h14v20" />
          <path d="m30 54 14-12 14 8 20-18" opacity="0.8" />
        </>
      );
    case "education":
      return (
        <>
          <path d="M60 46 22 60l38 14 38-14-38-14Z" />
          <path d="M32 65v12c0 6 12 10 28 10s28-4 28-10V65M96 56v14" />
        </>
      );
    case "technology":
      return (
        <>
          <circle cx="60" cy="58" r="32" opacity="0.55" />
          <circle cx="60" cy="58" r="18" opacity="0.75" />
          <path d="M60 58 86 36M86 24v12M24 80h18M96 70V58" />
          <circle cx="36" cy="42" r="3" fill="currentColor" stroke="none" />
          <circle cx="82" cy="78" r="3" fill="currentColor" stroke="none" />
        </>
      );
    case "workshops":
      return (
        <>
          <path d="m72 30 12-12a7 7 0 0 1 10 10l-12 12-10-10Z" />
          <path d="m68 38-36 36a7 7 0 0 0 10 10l36-36-10-10Z" />
          <path d="M28 28l8 8M92 84l-8-8" opacity="0.7" />
        </>
      );
    case "community":
      return (
        <>
          <circle cx="46" cy="44" r="11" />
          <circle cx="76" cy="48" r="8" />
          <path d="M24 82a22 22 0 0 1 44 0M68 76a14 14 0 0 1 28 6" />
        </>
      );
    case "other":
      return (
        <>
          <circle cx="60" cy="58" r="32" opacity="0.55" />
          <circle cx="60" cy="58" r="16" opacity="0.8" />
          <path d="M60 58 84 38" />
        </>
      );
  }
}

export function CategoryArtwork({ category }: { category: EventCategory }) {
  const style = {
    "--art-accent": ACCENTS[category],
    background: `radial-gradient(circle at 78% 18%, color-mix(in oklab, ${ACCENTS[category]} 34%, transparent), transparent 56%), linear-gradient(135deg, #101e44 0%, #0a1433 58%, #2a0f47 100%)`,
  } as CSSProperties;

  return (
    <div aria-hidden="true" style={style} className="absolute inset-0 overflow-hidden">
      <svg
        viewBox="0 0 120 116"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="absolute inset-0 h-full w-full text-[color:var(--art-accent)] opacity-45"
      >
        <path d="M0 24h120M0 58h120M0 92h120M24 0v116M60 0v116M96 0v116" opacity="0.18" />
        <Motif category={category} />
      </svg>
      <CategoryIcon category={category} className="absolute bottom-3 right-3 h-7 w-7 text-ice/25" />
    </div>
  );
}
