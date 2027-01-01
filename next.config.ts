import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Ticket attachments are limited to 10 MB; leave room for multipart encoding.
    proxyClientMaxBodySize: "12mb",
    serverActions: {
      bodySizeLimit: "12mb",
    },
  },
  async headers() {
    if (process.env.NOINDEX !== "true") {
      return [];
    }

    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noindex, nofollow, noarchive",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
