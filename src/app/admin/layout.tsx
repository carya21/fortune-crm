import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: '관리자 | 운세 CRM',
};

// /admin/* 경로의 루트 레이아웃
// 실제 UI는 /admin/login 또는 /admin/[storeSlug]/layout.tsx에서 제공
export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
