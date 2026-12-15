import type { NextConfig } from "next";

// STATIC_EXPORT=1 → plain HTML in out/ (any static host, Caddy previews). The form then posts to NEXT_PUBLIC_LEAD_ENDPOINT.
// NEXT_BASE_PATH=/<slug> when the build is served under a sub-path (previews live at preview.<domain>/<slug>/).
const staticExport = process.env.STATIC_EXPORT === "1";
const basePath = process.env.NEXT_BASE_PATH || undefined;

const nextConfig: NextConfig = {
  ...(staticExport
    ? { output: "export", images: { unoptimized: true }, trailingSlash: true, basePath }
    : { cacheComponents: true, partialPrefetching: true }),
  turbopack: {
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
