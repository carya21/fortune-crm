import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import FortuneDisplay from './FortuneDisplay';

interface PageProps {
    params: Promise<{ id: string }>;
}

export default async function FortunePage({ params }: PageProps) {
    const { id } = await params;

    const fortune = await prisma.fortune.findUnique({
        where: { id },
        include: {
            customer: true,
            menu: true,
        },
    });

    if (!fortune) return notFound();

    const today = new Date().toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        weekday: 'long',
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
        />
    );
}
