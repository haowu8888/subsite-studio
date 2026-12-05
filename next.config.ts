import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: ["*.localhost", "localhost", "*.lvh.me", "lvh.me"],
};

export default nextConfig;
