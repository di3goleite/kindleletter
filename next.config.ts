import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: [
    "jsdom",
    "sharp",
    "postgres",
    "@mozilla/readability",
    "linkedom",
    "nodemailer",
    "sanitize-html",
  ],
};

export default nextConfig;
