import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
    try {
        const today = new Date();
        const todayMonth = String(today.getMonth() + 1).padStart(2, '0');
        const todayDay = String(today.getDate()).padStart(2, '0');

        // 총 고객 수
        const totalCustomers = await prisma.customer.count();

        // 마케팅 동의 고객 수
        const marketingAgreed = await prisma.customer.count({
            where: { marketingAgree: true },
        });

        // 활성 고객
        const activeCustomers = await prisma.customer.count({
            where: { status: 'active' },
        });

        // 오늘 생일자
        const allCustomers = await prisma.customer.findMany({
            where: { status: 'active', marketingAgree: true },
        });
        const birthdayCustomers = allCustomers.filter(c => {
            const parts = c.birthDate.split('-');
            return parts[1] === todayMonth && parts[2] === todayDay;
        });

        // 오늘 생성된 운세
        const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        const todayFortunes = await prisma.fortune.count({
            where: { generatedAt: { gte: startOfDay } },
        });

        // 발송 통계
        const totalMessages = await prisma.messageJob.count();
        const sentMessages = await prisma.messageJob.count({
            where: { deliveryStatus: 'sent' },
        });
        const failedMessages = await prisma.messageJob.count({
            where: { deliveryStatus: 'failed' },
        });
        const pendingMessages = await prisma.messageJob.count({
            where: { deliveryStatus: 'pending' },
        });

        // 수신거부 고객
        const optedOut = await prisma.customer.count({
            where: { status: 'opted_out' },
        });

        // 최근 가입 고객 5명
        const recentCustomers = await prisma.customer.findMany({
            orderBy: { joinDate: 'desc' },
            take: 5,
        });

        // 마케팅 동의율
        const marketingRate = totalCustomers > 0 ? Math.round((marketingAgreed / totalCustomers) * 100) : 0;

        // 수신거부율
        const optOutRate = totalCustomers > 0 ? Math.round((optedOut / totalCustomers) * 100) : 0;

        return NextResponse.json({
            kpi: {
                totalCustomers,
                activeCustomers,
                marketingAgreed,
                marketingRate,
                birthdayCount: birthdayCustomers.length,
                todayFortunes,
                totalMessages,
                sentMessages,
                failedMessages,
                pendingMessages,
                optedOut,
                optOutRate,
            },
            birthdayCustomers: birthdayCustomers.map(c => ({
                id: c.id,
                name: c.customerName,
                birthDate: c.birthDate,
            })),
            recentCustomers: recentCustomers.map(c => ({
                id: c.id,
                name: c.customerName,
                phone: c.phoneNumberE164,
                birthDate: c.birthDate,
                marketingAgree: c.marketingAgree,
                joinDate: c.joinDate,
                status: c.status,
            })),
        });
    } catch (error) {
        console.error('Stats error:', error);
        return NextResponse.json({ error: '통계 조회에 실패했습니다.' }, { status: 500 });
    }
}
