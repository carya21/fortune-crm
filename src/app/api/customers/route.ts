import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { formatPhoneE164, hashPhone } from '@/lib/utils';
import { isMinor } from '@/lib/zodiac';
import { getTokenFromRequest } from '@/lib/auth';

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { customerName, birthDate, phone, gender, birthTime, marketingAgree, sourceChannel, campaignId, storeSlug } = body;

        if (!customerName || !birthDate || !phone || !storeSlug) {
            return NextResponse.json({ error: '필수 항목을 모두 입력해 주세요.' }, { status: 400 });
        }

        if (isMinor(birthDate)) {
            return NextResponse.json({ error: '만 14세 미만은 서비스를 이용할 수 없습니다.' }, { status: 400 });
        }

        // 매장 조회
        const store = await prisma.store.findUnique({ where: { storeSlug, active: true } });
        if (!store) {
            return NextResponse.json({ error: '매장을 찾을 수 없습니다.' }, { status: 404 });
        }

        const phoneE164 = formatPhoneE164(phone);
        const phoneHashed = hashPhone(phoneE164);

        // 같은 매장 내 기존 고객 확인
        const existing = await prisma.customer.findUnique({
            where: { storeId_phoneNumberE164: { storeId: store.id, phoneNumberE164: phoneE164 } },
        });

        let customer;

        if (existing) {
            customer = await prisma.customer.update({
                where: { id: existing.id },
                data: {
                    customerName, birthDate, gender, birthTime,
                    marketingAgree,
                    marketingAgreeAt: marketingAgree ? new Date() : existing.marketingAgreeAt,
                    lastFortuneAt: new Date(),
                },
            });
        } else {
            customer = await prisma.customer.create({
                data: {
                    storeId: store.id,
                    customerName, phoneNumberE164: phoneE164, phoneHash: phoneHashed,
                    birthDate, gender, birthTime, marketingAgree,
                    marketingAgreeAt: marketingAgree ? new Date() : null,
                    sourceChannel, campaignId,
                    lastFortuneAt: new Date(),
                },
            });
        }

        // 동의 로그
        const ip = request.headers.get('x-forwarded-for') || 'unknown';
        const userAgent = request.headers.get('user-agent') || 'unknown';
        const referrer = request.headers.get('referer') || null;

        await prisma.consentLog.create({
            data: {
                customerId: customer.id, storeId: store.id,
                consentType: 'service', consentValue: true,
                consentText: '운세 결과 제공을 위해 개인정보 처리에 동의합니다.',
                consentVersion: '1.0', ipAddress: ip, userAgent, referrer,
            },
        });

        if (marketingAgree) {
            await prisma.consentLog.create({
                data: {
                    customerId: customer.id, storeId: store.id,
                    consentType: 'marketing', consentValue: true,
                    consentText: '이벤트·쿠폰·기념일 문자 수신에 동의합니다.',
                    consentVersion: '1.0', ipAddress: ip, userAgent, referrer,
                },
            });
        }

        return NextResponse.json({ customer }, { status: 201 });
    } catch (error) {
        console.error('Customer creation error:', error);
        return NextResponse.json({ error: '서버 오류가 발생했습니다.' }, { status: 500 });
    }
}

export async function GET(request: Request) {
    try {
        // 미들웨어가 x-store-id 헤더 주입
        const storeId = request.headers.get('x-store-id');
        if (!storeId) {
            // 인증 쿠키로도 확인
            const auth = getTokenFromRequest(request);
            if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const search = searchParams.get('search') || '';
        const status = searchParams.get('status') || '';
        const marketing = searchParams.get('marketing') || '';
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '20');

        const where: Record<string, unknown> = { storeId };

        if (search) {
            where.OR = [
                { customerName: { contains: search, mode: 'insensitive' } },
                { phoneNumberE164: { contains: search } },
            ];
        }
        if (status) where.status = status;
        if (marketing === 'true') where.marketingAgree = true;
        else if (marketing === 'false') where.marketingAgree = false;

        const [customers, total] = await Promise.all([
            prisma.customer.findMany({
                where, orderBy: { joinDate: 'desc' }, skip: (page - 1) * limit, take: limit,
            }),
            prisma.customer.count({ where }),
        ]);

        return NextResponse.json({
            customers,
            pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
        });
    } catch (error) {
        console.error('Customer list error:', error);
        return NextResponse.json({ error: '서버 오류가 발생했습니다.' }, { status: 500 });
    }
}
