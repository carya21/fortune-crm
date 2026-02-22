/**
 * JWT + 비밀번호 해시 유틸
 * 외부 의존성 없이 Node.js 내장 crypto 모듈만 사용
 */

import crypto from 'crypto';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';
const ALGO = 'sha256';

// ──────────────────────────────────────────
// 비밀번호 해시 (scrypt)
// ──────────────────────────────────────────

export async function hashPassword(password: string): Promise<string> {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = await new Promise<Buffer>((resolve, reject) => {
        crypto.scrypt(password, salt, 64, (err, derivedKey) => {
            if (err) reject(err);
            else resolve(derivedKey);
        });
    });
    return `${salt}:${hash.toString('hex')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
    const [salt, hash] = stored.split(':');
    const inputHash = await new Promise<Buffer>((resolve, reject) => {
        crypto.scrypt(password, salt, 64, (err, derivedKey) => {
            if (err) reject(err);
            else resolve(derivedKey);
        });
    });
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), inputHash);
}

// ──────────────────────────────────────────
// JWT (HS256 — 수동 구현, 의존성 0)
// ──────────────────────────────────────────

export interface JwtPayload {
    storeId: string;
    storeSlug: string;
    storeName: string;
    email: string;
    iat: number;
    exp: number;
}

function b64url(str: string): string {
    return Buffer.from(str).toString('base64url');
}

function sign(header: object, payload: object): string {
    const h = b64url(JSON.stringify(header));
    const p = b64url(JSON.stringify(payload));
    const sig = crypto
        .createHmac(ALGO, JWT_SECRET)
        .update(`${h}.${p}`)
        .digest('base64url');
    return `${h}.${p}.${sig}`;
}

export function createToken(payload: Omit<JwtPayload, 'iat' | 'exp'>): string {
    const now = Math.floor(Date.now() / 1000);
    return sign(
        { alg: 'HS256', typ: 'JWT' },
        { ...payload, iat: now, exp: now + 60 * 60 * 24 * 7 } // 7일
    );
}

export function verifyToken(token: string): JwtPayload | null {
    try {
        const [h, p, sig] = token.split('.');
        const expected = crypto
            .createHmac(ALGO, JWT_SECRET)
            .update(`${h}.${p}`)
            .digest('base64url');
        if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;

        const payload = JSON.parse(Buffer.from(p, 'base64url').toString()) as JwtPayload;
        if (payload.exp < Math.floor(Date.now() / 1000)) return null;
        return payload;
    } catch {
        return null;
    }
}

// ──────────────────────────────────────────
// 요청에서 JWT 추출
// ──────────────────────────────────────────

export function getTokenFromRequest(request: Request): JwtPayload | null {
    const cookie = request.headers.get('cookie') || '';
    const match = cookie.match(/admin_token=([^;]+)/);
    if (!match) return null;
    return verifyToken(match[1]);
}
