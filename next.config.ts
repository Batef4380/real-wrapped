import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // snapshots and fonts are read with fs at runtime, so tracing cannot discover them on its own
  outputFileTracingIncludes: {
    "/api/wrapped": ["./data/**/*"],
    "/w/[network]/[id]": ["./data/**/*", "./assets/**/*"],
  },
};

export default nextConfig;
