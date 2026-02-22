import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getZodiacSign } from '@/lib/zodiac';
import { generateFortune } from '@/lib/fortune';
import { decryptIfPresent } from '@/lib/crypto';

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { customerId, storeSlug } = body;

        if (!customerId) {
            return NextResponse.json({ error: 'customerId가 필요합니다.' }, { status: 400 });
        }

        const customer = await prisma.customer.findUnique({
            where: { id: customerId },
            include: { store: true },
        });

        if (!customer) {
            return NextResponse.json({ error: '고객을 찾을 수 없습니다.' }, { status: 404 });
        }

        // storeSlug가 전달된 경우 매장 검증
        if (storeSlug && customer.store.storeSlug !== storeSlug) {
            return NextResponse.json({ error: '잘못된 요청입니다.' }, { status: 403 });
        }

        const zodiac = getZodiacSign(customer.birthDate);

        // 해당 매장 메뉴만 조회
        const menus = await prisma.menu.findMany({
            where: { storeId: customer.storeId, available: true },
        });

        // 해당 매장 OpenAI 키 복호화
        const openaiKey = decryptIfPresent(customer.store.openaiKeyEnc);

        // AI 운세 생성 (해당 매장 키 사용)
        const fortuneResult = await generateFortune(
            {
                customerName: customer.customerName,
                birthDate: customer.birthDate,
                zodiacSign: zodiac.name,
                zodiacElement: zodiac.element,
                zodiacTrait: zodiac.trait,
                menuList: menus.map(m => ({ name: m.name, tags: m.tags, element: m.element })),
            },
            openaiKey // 매장별 OpenAI 키 주입
        );

        const matchedMenu = menus.find(m => m.name === fortuneResult.luckyMenuName);

        const fortune = await prisma.fortune.create({
            data: {
                storeId: customer.storeId,
                customerId: customer.id,
                zodiacSign: zodiac.name,
                todayEnergy: fortuneResult.todayEnergy,
                actionAdvice: fortuneResult.actionAdvice,
                luckyMenu: fortuneResult.luckyMenuName,
                luckyMenuId: matchedMenu?.id || null,
            },
        });

        await prisma.customer.update({
            where: { id: customer.id },
            data: { lastFortuneAt: new Date() },
        });

        return NextResponse.json({ fortune }, { status: 201 });
    } catch (error) {
        console.error('Fortune generation error:', error);
        return NextResponse.json({ error: '운세 생성에 실패했습니다.' }, { status: 500 });
    }
}
