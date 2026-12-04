import type { NextConfig } from "next";

const isPages = process.env.GITHUB_PAGES === "true";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Static export for GitHub Pages (served from /tradeoff)
  output: "export",
  basePath: isPages ? "/tradeoff" : "",
  images: { unoptimized: true },
  trailingSlash: true,
};

export default nextConfig;
