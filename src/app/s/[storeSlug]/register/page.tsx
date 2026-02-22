import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import StoreRegisterClient from './StoreRegisterClient';

interface PageProps { params: Promise<{ storeSlug: string }> }

export default async function StoreRegisterPage({ params }: PageProps) {
    const { storeSlug } = await params;
    const store = await prisma.store.findUnique({
        where: { storeSlug, active: true },
        select: { storeSlug: true, storeName: true, logoEmoji: true, themeColor: true },
    });
    if (!store) return notFound();
    return <StoreRegisterClient store={store} />;
}
