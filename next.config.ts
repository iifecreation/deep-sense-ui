import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
  // Public forms (demo requests, scam reports) post to /api/* on this site; forward them to the API.
  // API_PROXY_TARGET is server-side only; it falls back to the control API URL, and to localhost in development.
  async rewrites() {
    const target =
      process.env.API_PROXY_TARGET ||
      process.env.NEXT_PUBLIC_CONTROL_API_URL ||
      (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:8000');
    if (!target) {
      console.warn('API_PROXY_TARGET is not set: public forms on this site cannot reach the API.');
      return [];
    }
    return [{ source: '/api/:path*', destination: `${target.replace(/\/+$/, '')}/api/:path*` }];
  },
};

export default nextConfig;
