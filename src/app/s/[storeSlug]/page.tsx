import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import StoreLandingClient from './StoreLandingClient';

interface PageProps { params: Promise<{ storeSlug: string }> }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { storeSlug } = await params;
    const decodedSlug = decodeURIComponent(storeSlug);
    const store = await prisma.store.findUnique({ where: { storeSlug: decodedSlug } });
    if (!store) return { title: '페이지를 찾을 수 없습니다' };
    return {
        title: `${store.storeName}이 봐드리는 오늘의 운세!`,
        description: `${store.storeName}과 함께하는 별자리 운세. 나만의 행운 메뉴를 확인하세요!`,
    };
}

export default async function StoreLandingPage({ params }: PageProps) {
    const { storeSlug } = await params;
    const decodedSlug = decodeURIComponent(storeSlug);
    const store = await prisma.store.findUnique({
        where: { storeSlug: decodedSlug, active: true },
        select: { storeSlug: true, storeName: true, logoEmoji: true, themeColor: true },
    });

    if (!store) return notFound();

    return <StoreLandingClient store={store} />;
}
