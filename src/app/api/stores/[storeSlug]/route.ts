import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getTokenFromRequest } from '@/lib/auth';
import { encryptIfPresent, decryptIfPresent } from '@/lib/crypto';

interface Params { params: Promise<{ storeSlug: string }> }

/**
 * GET /api/stores/[storeSlug] — 설정 조회 (복호화된 키 미노출, 존재 여부만 반환)
 */
export async function GET(request: Request, { params }: Params) {
    const { storeSlug } = await params;
    const auth = getTokenFromRequest(request);
    if (!auth || auth.storeSlug !== storeSlug) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const store = await prisma.store.findUnique({ where: { storeSlug } });
    if (!store) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    return NextResponse.json({
        storeName: store.storeName,
        storeSlug: store.storeSlug,
        ownerEmail: store.ownerEmail,
        themeColor: store.themeColor,
        logoEmoji: store.logoEmoji,
        dsSender: store.dsSender,
        dsOptOut: store.dsOptOut,
        plan: store.plan,
        // 키 존재 여부만 노출 (값은 절대 반환 안 함)
        hasOpenaiKey: !!store.openaiKeyEnc,
        hasDsUserId: !!store.dsUserIdEnc,
        hasDsApiKey: !!store.dsApiKeyEnc,
    });
}

/**
 * PATCH /api/stores/[storeSlug] — 설정 업데이트
 */
export async function PATCH(request: Request, { params }: Params) {
    const { storeSlug } = await params;
    const auth = getTokenFromRequest(request);
    if (!auth || auth.storeSlug !== storeSlug) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const {
        storeName, themeColor, logoEmoji,
        openaiKey, dsUserId, dsApiKey, dsSender, dsOptOut,
    } = body;

    const updateData: Record<string, unknown> = {};
    if (storeName?.trim()) updateData.storeName = storeName.trim();
    if (themeColor) updateData.themeColor = themeColor;
    if (logoEmoji) updateData.logoEmoji = logoEmoji;
    if (dsSender !== undefined) updateData.dsSender = dsSender || null;
    if (dsOptOut !== undefined) updateData.dsOptOut = dsOptOut || null;

    // API 키는 값이 있을 때만 업데이트 (빈 문자열이면 그냥 무시)
    if (openaiKey?.trim()) updateData.openaiKeyEnc = encryptIfPresent(openaiKey);
    if (dsUserId?.trim()) updateData.dsUserIdEnc = encryptIfPresent(dsUserId);
    if (dsApiKey?.trim()) updateData.dsApiKeyEnc = encryptIfPresent(dsApiKey);

    const updated = await prisma.store.update({
        where: { storeSlug },
        data: updateData,
    });

    return NextResponse.json({
        success: true,
        storeName: updated.storeName,
        themeColor: updated.themeColor,
        logoEmoji: updated.logoEmoji,
    });
}

/**
 * 내부 전용: 특정 매장의 복호화된 API 키 가져오기
 * (fortune API, SMS API에서 사용 — HTTP로는 노출 안 됨)
 */
export async function getStoreKeys(storeId: string) {
    const store = await prisma.store.findUnique({ where: { id: storeId } });
    if (!store) return null;
    return {
        openaiKey: decryptIfPresent(store.openaiKeyEnc),
        dsUserId: decryptIfPresent(store.dsUserIdEnc),
        dsApiKey: decryptIfPresent(store.dsApiKeyEnc),
        dsSender: store.dsSender,
        dsOptOut: store.dsOptOut,
        storeName: store.storeName,
        logoEmoji: store.logoEmoji,
        themeColor: store.themeColor,
    };
}
