"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { canOptimizeImage, isSafeImageUrl } from "@/lib/image-hosts";
import type { EventCategory } from "@/lib/events/types";
import { CategoryArtwork } from "./category-artwork";

/**
 * Provider image with category artwork underneath until the image is known to
 * be usable. Keeping the fallback mounted during loading also covers failures
 * that happen before React hydrates and can attach `onError`.
 */
export function EventImage({
  url,
  category,
}: {
  url: string;
  category: EventCategory;
}) {
  const [sourceUrl, setSourceUrl] = useState(url);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);

  // A card can be reused for a different event after client-side filtering.
  // Reset the image state during render so a previous failure never sticks.
  if (sourceUrl !== url) {
    setSourceUrl(url);
    setLoaded(false);
    setFailed(false);
  }

  useEffect(() => {
    const image = imageRef.current;
    if (!image || !image.complete) return;
    // Cached loads and broken requests can both finish before hydration.
    if (image.naturalWidth > 0) setLoaded(true);
    else setFailed(true);
  }, [url]);

  if (failed || !isSafeImageUrl(url)) return <CategoryArtwork category={category} />;

  const imageClass = `object-contain transition duration-base group-hover:scale-[1.02] ${
    loaded ? "opacity-100" : "opacity-0"
  }`;
  const loadingProps = {
    ref: imageRef,
    loading: "lazy" as const,
    referrerPolicy: "no-referrer" as const,
    onLoad: () => setLoaded(true),
    onError: () => setFailed(true),
  };

  if (canOptimizeImage(url)) {
    return (
      <>
        {loaded ? null : <CategoryArtwork category={category} />}
        <Image
          {...loadingProps}
          alt=""
          src={url}
          fill
          sizes="(min-width: 1440px) 22vw, (min-width: 1024px) 30vw, (min-width: 640px) 48vw, 100vw"
          className={imageClass}
        />
      </>
    );
  }

  return (
    <>
      {loaded ? null : <CategoryArtwork category={category} />}
      {/* eslint-disable-next-line @next/next/no-img-element -- deliberate fallback for arbitrary provider image hosts */}
      <img
        {...loadingProps}
        alt=""
        src={url}
        decoding="async"
        className={`absolute inset-0 h-full w-full ${imageClass}`}
      />
    </>
  );
}
