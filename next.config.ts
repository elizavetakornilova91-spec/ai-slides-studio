import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        https: false,
        "node:fs": false,
        "node:https": false,
      };
    }
    return config;
  },
};

export default nextConfig;
