import type { NextConfig } from 'next';

const API_URL = process.env.API_URL ?? 'http://localhost:4000';

const nextConfig: NextConfig = {
  // The browser only talks to this site, so the login cookies are first-party even when
  // the API is hosted on another domain.
  rewrites: async () => [{ source: '/api/:path*', destination: `${API_URL}/:path*` }],
  // Writing and then translating a recap can take longer than the default of 30 seconds.
  experimental: { proxyTimeout: 60_000 },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
