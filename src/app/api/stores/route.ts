import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/auth';
import { encryptIfPresent } from '@/lib/crypto';

/**
 * POST /api/stores
 * 매장 등록 (온보딩)
 */
export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { storeName, storeSlug, email, password } = body;

        if (!storeName?.trim() || !storeSlug?.trim() || !email?.trim() || !password) {
            return NextResponse.json({ error: '모든 필드를 입력해주세요.' }, { status: 400 });
        }

        // slug 형식 검증 (소문자, 숫자, 하이픈만)
        const slugRegex = /^[a-zA-Z0-9가-힣ㄱ-ㅎㅏ-ㅣ\-_]{2,30}$/;
        if (!slugRegex.test(storeSlug)) {
            return NextResponse.json({
                error: 'URL 식별자는 2~30자의 한글, 영문, 숫자, -, _만 사용할 수 있습니다.',
            }, { status: 400 });
        }

        if (password.length < 8) {
            return NextResponse.json({ error: '비밀번호는 8자 이상이어야 합니다.' }, { status: 400 });
        }

        // 중복 체크
        const [existingSlug, existingEmail] = await Promise.all([
            prisma.store.findUnique({ where: { storeSlug } }),
            prisma.store.findUnique({ where: { ownerEmail: email } }),
        ]);

        if (existingSlug) {
            return NextResponse.json({ error: '이미 사용 중인 URL 식별자입니다.' }, { status: 409 });
        }
        if (existingEmail) {
            return NextResponse.json({ error: '이미 가입된 이메일입니다.' }, { status: 409 });
        }

        const passwordHash = await hashPassword(password);

        const store = await prisma.store.create({
            data: {
                storeName: storeName.trim(),
                storeSlug: storeSlug.trim(),
                ownerEmail: email.trim().toLowerCase(),
                passwordHash,
            },
        });

        // 기본 메뉴 자동 생성
        const defaultMenus = [
            { name: '매운닭발', tags: ['火', '스트레스해소', '매운맛'], element: '火', price: 18000 },
            { name: '육회', tags: ['金', '재물운', '신선'], element: '金', price: 25000 },
            { name: '삼겹살', tags: ['土', '안정', '든든함'], element: '土', price: 16000 },
            { name: '해물파전', tags: ['水', '소통운', '바다'], element: '水', price: 15000 },
            { name: '된장찌개', tags: ['土', '건강운', '따뜻함'], element: '土', price: 8000 },
            { name: '불고기', tags: ['火', '사랑운', '달콤'], element: '火', price: 17000 },
            { name: '잡채', tags: ['木', '조화', '다양성'], element: '木', price: 12000 },
            { name: '비빔냉면', tags: ['水', '새로운시작', '시원'], element: '水', price: 10000 },
        ];

        await prisma.menu.createMany({
            data: defaultMenus.map(m => ({
                ...m,
                tags: JSON.stringify(m.tags),
                storeId: store.id
            })),
        });

        return NextResponse.json({
            success: true,
            storeSlug: store.storeSlug,
            storeName: store.storeName,
        }, { status: 201 });
    } catch (error) {
        console.error('Store create error:', error);
        return NextResponse.json({ error: '서버 오류가 발생했습니다.' }, { status: 500 });
    }
}

/**
 * PATCH /api/stores/[storeSlug]  — 설정 업데이트
 * 별도 파일로 분리: /api/stores/[storeSlug]/route.ts
 */
