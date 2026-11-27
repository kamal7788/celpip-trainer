import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@celpip/core", "@celpip/db", "@celpip/content"],
  serverExternalPackages: ["@prisma/client"],
};

export default nextConfig;
