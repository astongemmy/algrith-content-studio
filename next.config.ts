import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  partialPrefetching: true,
  cacheComponents: true,
  experimental: {
    agentFeedback: true,
  },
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
