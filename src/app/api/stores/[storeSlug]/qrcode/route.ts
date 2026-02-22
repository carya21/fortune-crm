import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getTokenFromRequest } from '@/lib/auth';
import QRCode from 'qrcode';

interface Params { params: Promise<{ storeSlug: string }> }

/**
 * GET /api/stores/[storeSlug]/qrcode
 * QR 코드 PNG 이미지 반환
 */
export async function GET(request: Request, { params }: Params) {
    const { storeSlug } = await params;
    const auth = getTokenFromRequest(request);
    if (!auth || auth.storeSlug !== storeSlug) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const store = await prisma.store.findUnique({ where: { storeSlug } });
    if (!store) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const targetUrl = `${appUrl}/s/${storeSlug}?utm_source=qr&utm_medium=table&utm_campaign=fortune`;

    const { searchParams } = new URL(request.url);
    const format = searchParams.get('format') || 'png'; // png | svg | dataurl

    try {
        if (format === 'svg') {
            const svg = await QRCode.toString(targetUrl, {
                type: 'svg',
                margin: 2,
                color: { dark: store.themeColor || '#8b5cf6', light: '#ffffff' },
                width: 400,
            });
            return new NextResponse(svg, {
                headers: {
                    'Content-Type': 'image/svg+xml',
                    'Content-Disposition': `attachment; filename="qr-${storeSlug}.svg"`,
                },
            });
        }

        if (format === 'dataurl') {
            const dataUrl = await QRCode.toDataURL(targetUrl, {
                margin: 2,
                color: { dark: store.themeColor || '#8b5cf6', light: '#ffffff' },
                width: 400,
            });
            return NextResponse.json({ dataUrl, url: targetUrl });
        }

        // PNG (기본)
        const buffer = await QRCode.toBuffer(targetUrl, {
            margin: 2,
            color: { dark: '#1a1a2e', light: '#ffffff' },
            width: 400,
        });

        return new NextResponse(new Uint8Array(buffer), {
            headers: {
                'Content-Type': 'image/png',
                'Content-Disposition': `attachment; filename="qr-${storeSlug}.png"`,
                'Cache-Control': 'no-store',
            },
        });
    } catch (error) {
        console.error('QR generation error:', error);
        return NextResponse.json({ error: 'QR 생성 실패' }, { status: 500 });
    }
}
