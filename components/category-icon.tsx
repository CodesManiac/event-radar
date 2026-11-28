import type { EventCategory } from "@/lib/events/types";

/** Recognizable, dependency-free glyphs for every canonical category. */
export function CategoryIcon({
  category,
  className = "h-5 w-5",
}: {
  category: EventCategory;
  className?: string;
}) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    ariaHidden: true,
    className,
  };

  switch (category) {
    case "music":
      return (
        <svg {...common}>
          <path d="M9 18V6l10-2v12" />
          <circle cx="6.5" cy="18" r="2.5" />
          <circle cx="16.5" cy="16" r="2.5" />
        </svg>
      );
    case "sports":
      return (
        <svg {...common}>
          <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
          <path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 20h8" />
        </svg>
      );
    case "arts-entertainment":
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M8 5v14M16 5v14M3 10h5M16 10h5M3 14h5M16 14h5" />
        </svg>
      );
    case "business":
      return (
        <svg {...common}>
          <rect x="3" y="7" width="18" height="13" rx="2" />
          <path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 12h18M9 12v3M12 12v5M15 12v2" />
        </svg>
      );
    case "education":
      return (
        <svg {...common}>
          <path d="M12 6 2.5 10l9.5 4 9.5-4L12 6Z" />
          <path d="M6 12v5c0 1.3 2.7 2.5 6 2.5s6-1.2 6-2.5v-5M21 10v6" />
        </svg>
      );
    case "technology":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <circle cx="12" cy="12" r="4" />
          <path d="M12 12 19 6.5M17 3v3M4 20h4M20 17v-3" />
        </svg>
      );
    case "workshops":
      return (
        <svg {...common}>
          <path d="m14.5 6.5 3-3a2.1 2.1 0 0 1 3 3l-3 3-3-3Z" />
          <path d="m13 8-8 8a2.1 2.1 0 0 0 3 3l8-8M4 4l2 2M20 20l-2-2" />
        </svg>
      );
    case "community":
      return (
        <svg {...common}>
          <circle cx="9" cy="8" r="3" />
          <circle cx="17" cy="9" r="2.5" />
          <path d="M3.5 20a5.5 5.5 0 0 1 11 0M15 15.5a4.5 4.5 0 0 1 5.5 4.5" />
        </svg>
      );
    case "other":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="4.5" />
          <path d="M12 12 18.5 7" />
        </svg>
      );
  }
}
