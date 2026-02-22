import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyPassword, createToken } from '@/lib/auth';

export async function POST(request: Request) {
    try {
        const { email, password } = await request.json();
        if (!email || !password) {
            return NextResponse.json({ error: '이메일과 비밀번호를 입력해주세요.' }, { status: 400 });
        }

        const store = await prisma.store.findUnique({ where: { ownerEmail: email } });
        if (!store || !store.active) {
            return NextResponse.json({ error: '이메일 또는 비밀번호가 올바르지 않습니다.' }, { status: 401 });
        }

        const valid = await verifyPassword(password, store.passwordHash);
        if (!valid) {
            return NextResponse.json({ error: '이메일 또는 비밀번호가 올바르지 않습니다.' }, { status: 401 });
        }

        const token = createToken({
            storeId: store.id,
            storeSlug: store.storeSlug,
            storeName: store.storeName,
            email: store.ownerEmail,
        });

        const response = NextResponse.json({
            success: true,
            storeSlug: store.storeSlug,
            storeName: store.storeName,
        });

        response.cookies.set('admin_token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 7, // 7일
            path: '/',
        });

        return response;
    } catch (error) {
        console.error('Login error:', error);
        return NextResponse.json({ error: '서버 오류가 발생했습니다.' }, { status: 500 });
    }
}
