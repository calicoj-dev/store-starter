import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The SQL files are shown inside the app, so they must ship with the deployment.
  outputFileTracingIncludes: { "/**": ["./supabase/sql/**/*"] },
  // This project's folder, even with other projects nearby.
  outputFileTracingRoot: process.cwd(),
};

export default nextConfig;
