"use client";

import Image from "next/image";
import { useState } from "react";
import { canOptimizeImage, isSafeImageUrl } from "@/lib/image-hosts";
import type { EventCategory } from "@/lib/events/types";
import { CategoryArtwork } from "./category-artwork";

/**
 * Provider image with a decorative fallback. Arbitrary organizer hosts are
 * loaded by the browser rather than proxied; a broken URL never reaches the
 * server and simply swaps to category artwork.
 */
export function EventImage({
  url,
  category,
}: {
  url: string;
  category: EventCategory;
}) {
  const [failed, setFailed] = useState(false);
  if (failed || !isSafeImageUrl(url)) return <CategoryArtwork category={category} />;

  if (canOptimizeImage(url)) {
    return (
      <Image
        src={url}
        alt=""
        fill
        loading="lazy"
        referrerPolicy="no-referrer"
        sizes="(min-width: 1440px) 22vw, (min-width: 1024px) 30vw, (min-width: 640px) 48vw, 100vw"
        onError={() => setFailed(true)}
        className="object-contain transition duration-base group-hover:scale-[1.02]"
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- deliberate fallback for arbitrary provider image hosts
    <img
      src={url}
      alt=""
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="absolute inset-0 h-full w-full object-contain transition duration-base group-hover:scale-[1.02]"
    />
  );
}
