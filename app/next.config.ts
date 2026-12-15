import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Images are pre-generated at several widths (scripts/image-widths.py) and picked by a custom loader,
  // so they come straight from the CDN: no per-request resizing (cold resizes on Vercel took up to 13 s).
  images: {
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
    imageSizes: [128, 256, 384, 480],
    deviceSizes: [640, 828, 1080, 1440],
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
