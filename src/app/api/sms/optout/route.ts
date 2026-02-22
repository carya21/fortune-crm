import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/**
 * POST /api/sms/optout
 * 수신거부 처리 (080 무료거부 연동 또는 웹 직접 거부)
 * Body: { phone } 또는 { customerId }
 */
export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { phone, customerId } = body;

        let customers: { id: string, storeId: string }[] = [];
        if (customerId) {
            const customer = await prisma.customer.findUnique({ where: { id: customerId } });
            if (customer) customers = [customer];
        } else if (phone) {
            // 01012345678 또는 +821012345678 형태 모두 처리
            const normalized = phone.startsWith('+82')
                ? phone
                : '+82' + phone.replace(/^0/, '').replace(/\D/g, '');
            customers = await prisma.customer.findMany({
                where: { phoneNumberE164: normalized },
                select: { id: true, storeId: true },
            });
        }

        if (customers.length === 0) {
            return NextResponse.json({ error: '고객을 찾을 수 없습니다.' }, { status: 404 });
        }

        const customerIds = customers.map(c => c.id);

        // 수신거부 처리 (모든 매장 대상)
        await prisma.customer.updateMany({
            where: { id: { in: customerIds } },
            data: {
                marketingAgree: false,
                marketingOptOutAt: new Date(),
                status: 'opted_out',
            },
        });

        // 대기 중인 메시지 취소
        await prisma.messageJob.updateMany({
            where: {
                customerId: { in: customerIds },
                deliveryStatus: 'pending',
            },
            data: {
                deliveryStatus: 'cancelled',
                failReason: '수신거부',
            },
        });

        // 동의 로그 기록
        const ip = request.headers.get('x-forwarded-for') || 'unknown';
        const userAgent = request.headers.get('user-agent') || 'unknown';

        await prisma.consentLog.createMany({
            data: customers.map((c) => ({
                customerId: c.id,
                storeId: c.storeId,
                consentType: 'marketing',
                consentValue: false,
                consentText: '수신거부 요청에 의해 마케팅 동의 철회',
                consentVersion: '1.0',
                ipAddress: ip,
                userAgent: userAgent,
            })),
        });

        return NextResponse.json({ success: true, message: '수신거부가 처리되었습니다.' });
    } catch (error) {
        console.error('Opt-out error:', error);
        return NextResponse.json({ error: '서버 오류가 발생했습니다.' }, { status: 500 });
    }
}
