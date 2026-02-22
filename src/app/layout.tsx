import type { Metadata, Viewport } from 'next';
import './globals.css';

export const viewport: Viewport = {
  themeColor: '#8b5cf6',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export const metadata: Metadata = {
  title: '오늘의 운세 | Mr. 곽 식당',
  description:
    '별자리와 오행으로 알아보는 오늘의 운세! 나에게 딱 맞는 행운 메뉴를 확인하고 특별한 혜택을 받아보세요.',
  keywords: '운세, 별자리, 오행, 메뉴추천, 식당, 쿠폰, Mr 곽 식당',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: '곽식당 운세',
  },
  openGraph: {
    title: '오늘의 운세 | Mr. 곽 식당',
    description: '별자리와 오행으로 알아보는 나만의 행운 메뉴!',
    type: 'website',
    locale: 'ko_KR',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <head>
        {/* PWA iOS */}
        <link rel="apple-touch-icon" href="/icons/icon-192x192.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
      </head>
      <body>{children}</body>
    </html>
  );
}
