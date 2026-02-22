import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
    try {
        const messages = await prisma.messageJob.findMany({
            include: { customer: true },
            orderBy: { scheduledAt: 'desc' },
            take: 50,
        });

        return NextResponse.json({
            messages: messages.map(m => ({
                id: m.id,
                customerName: m.customer.customerName,
                customerId: m.customerId,
                messageType: m.messageType,
                channel: m.channel,
                scheduledAt: m.scheduledAt,
                sentAt: m.sentAt,
                deliveryStatus: m.deliveryStatus,
                failReason: m.failReason,
            })),
        });
    } catch (error) {
        console.error('Messages error:', error);
        return NextResponse.json({ error: '메시지 조회에 실패했습니다.' }, { status: 500 });
    }
}
