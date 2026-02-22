import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import FortuneDisplay from '@/app/fortune/[id]/FortuneDisplay';

interface PageProps {
    params: Promise<{ storeSlug: string; id: string }>;
}

export default async function StoreFortuneResultPage({ params }: PageProps) {
    const { storeSlug, id } = await params;
    const decodedSlug = decodeURIComponent(storeSlug);

    const fortune = await prisma.fortune.findUnique({
        where: { id },
        include: {
            customer: true,
            menu: true,
            store: { select: { storeSlug: true, storeName: true, logoEmoji: true } },
        },
    });

    if (!fortune || fortune.store.storeSlug !== decodedSlug) return notFound();

    const today = new Date().toLocaleDateString('ko-KR', {
        year: 'numeric', month: 'long', day: 'numeric', weekday: 'long',
    });

    return (
        <FortuneDisplay
            fortune={{
                id: fortune.id,
                zodiacSign: fortune.zodiacSign,
                todayEnergy: fortune.todayEnergy,
                actionAdvice: fortune.actionAdvice,
                luckyMenu: fortune.luckyMenu,
                customer: {
                    customerName: fortune.customer.customerName,
                    marketingAgree: fortune.customer.marketingAgree,
                },
                menu: fortune.menu ? { element: fortune.menu.element } : null,
            }}
            today={today}
            storeName={fortune.store.storeName}
            homeUrl={`/s/${storeSlug}`}
        />
    );
}
