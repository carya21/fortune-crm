import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Vercel 배포 최적화
  output: 'standalone',

  // 이미지 최적화
  images: {
    formats: ['image/avif', 'image/webp'],
  },

  // turbopack root 경고 해결
  turbopack: {
    root: process.cwd(),
  },

  // PWA 관련 헤더
  async headers() {
    return [
      {
        source: '/manifest.json',
        headers: [
          { key: 'Content-Type', value: 'application/manifest+json' },
          { key: 'Cache-Control', value: 'public, max-age=86400' },
        ],
      },
      {
        source: '/api/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
        ],
      },
    ];
  },
};

export default nextConfig;
