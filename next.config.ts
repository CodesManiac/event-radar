import type { NextConfig } from "next";
import { OPTIMIZED_IMAGE_HOSTS } from "./lib/image-hosts";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  // Streamed Cache Components are revealed by client scripts, so they can
  // never satisfy the required no-JavaScript URL-driven feed. Render this
  // route's query-dependent content in the initial HTML instead.
  cacheComponents: false,
  partialPrefetching: false,
  images: {
    /**
     * Provider image hosts observed in verified payloads (see
     * `lib/image-hosts.ts`); anything else fails closed instead of being
     * proxied through the server. The event card renders such hosts as a
     * plain lazy <img> rather than crashing on the unconfigured hostname.
     */
    remotePatterns: OPTIMIZED_IMAGE_HOSTS.map((hostname) => ({
      protocol: "https" as const,
      hostname,
    })),
  },
  turbopack: {
    // Make the repository root explicit so a parent-directory lockfile is
    // never considered part of this project's build graph.
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
