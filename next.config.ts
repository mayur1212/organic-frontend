import type { NextConfig } from "next";

const backendUrl = (process.env.NEXT_PUBLIC_API_URL || process.env.NETLIFY_BACKEND_URL)?.replace(/\/+$/, "");

const nextConfig: NextConfig = {
  ...(backendUrl ? { env: { NEXT_PUBLIC_API_URL: backendUrl } } : {}),
  experimental: {
    agentFeedback: true,
    serverActions: { bodySizeLimit: "17mb" },
  },
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    return [{
      source: "/products",
      has: [{ type: "query", key: "category", value: "(?<categorySlug>[a-z0-9]+(?:-[a-z0-9]+)*)" }],
      destination: "/categories/:categorySlug",
      permanent: false,
    }];
  },
  async rewrites() {
    if (!backendUrl) return [];

    return ["/api/health", "/api/categories", "/api/categories/home", "/api/products", "/api/products/popular", "/api/products/:id"].map((path) => ({
      source: path,
      destination: backendUrl + path,
    }));
  },
};

export default nextConfig;
