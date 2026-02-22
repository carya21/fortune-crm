import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Edge Runtime에서 Web Crypto API로 JWT 검증
// Node.js crypto 모듈은 Edge Runtime 불가 → 직접 구현

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';

async function getHmacKey(secret: string): Promise<CryptoKey> {
    const encoder = new TextEncoder();
    return crypto.subtle.importKey(
        'raw',
        encoder.encode(secret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['verify']
    );
}

function base64urlDecode(str: string): Uint8Array {
    const base64 = str.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + (4 - (base64.length % 4)) % 4, '=');
    const binary = atob(padded);
    return Uint8Array.from(binary, c => c.charCodeAt(0));
}

async function verifyJwt(token: string): Promise<{ storeId: string; storeSlug: string; exp: number } | null> {
    try {
        const parts = token.split('.');
        if (parts.length !== 3) return null;
        const [h, p, s] = parts;

        const key = await getHmacKey(JWT_SECRET);
        const encoder = new TextEncoder();
        const data = encoder.encode(`${h}.${p}`);
        const sig = base64urlDecode(s);

        const valid = await crypto.subtle.verify('HMAC', key, sig as any, data as any);
        if (!valid) return null;

        const payload = JSON.parse(new TextDecoder().decode(base64urlDecode(p)));
        if (payload.exp < Math.floor(Date.now() / 1000)) return null;

        return payload;
    } catch {
        return null;
    }
}

export async function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;

    // 보호 제외 경로
    if (
        pathname === '/admin/login' ||
        pathname === '/admin' ||
        pathname === '/onboard' ||
        pathname.startsWith('/s/') ||
        pathname.startsWith('/api/auth/') ||
        pathname === '/api/stores' ||
        pathname.startsWith('/api/stores/')
    ) {
        return NextResponse.next();
    }

    if (pathname.startsWith('/admin/')) {
        const segments = pathname.split('/').filter(Boolean);
        const storeSlugFromUrl = decodeURIComponent(segments[1] || '');

        const token = request.cookies.get('admin_token')?.value;
        if (!token) {
            return NextResponse.redirect(new URL('/admin/login', request.url));
        }

        const payload = await verifyJwt(token);
        if (!payload) {
            const response = NextResponse.redirect(new URL('/admin/login', request.url));
            response.cookies.delete('admin_token');
            return response;
        }

        // 자기 매장만 접근
        if (storeSlugFromUrl && payload.storeSlug !== storeSlugFromUrl) {
            return NextResponse.redirect(
                new URL(`/admin/${payload.storeSlug}`, request.url)
            );
        }

        // storeId를 헤더로 전달
        const requestHeaders = new Headers(request.headers);
        requestHeaders.set('x-store-id', payload.storeId);
        requestHeaders.set('x-store-slug', encodeURIComponent(payload.storeSlug));

        return NextResponse.next({ request: { headers: requestHeaders } });
    }

    return NextResponse.next();
}

export const config = {
    matcher: ['/admin/:path*'],
};
