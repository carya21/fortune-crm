/**
 * API 키 암호화/복호화 (AES-256-GCM)
 * 환경변수 ENCRYPTION_KEY (hex 64자 = 32 bytes)
 *
 * 생성 방법:
 *   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
 */

import crypto from 'crypto';

const ALGO = 'aes-256-gcm';
const KEY_HEX = process.env.ENCRYPTION_KEY || '';

function getKey(): Buffer {
    if (!KEY_HEX || KEY_HEX.length < 64) {
        // 개발 환경 fallback (운영에서는 반드시 설정해야 함)
        return crypto.scryptSync('dev-encryption-key-change-me', 'salt', 32);
    }
    return Buffer.from(KEY_HEX, 'hex');
}

/**
 * 평문 → 암호화된 Base64 문자열 (iv:authTag:ciphertext)
 */
export function encryptApiKey(plaintext: string): string {
    const key = getKey();
    const iv = crypto.randomBytes(12); // GCM: 96-bit IV
    const cipher = crypto.createCipheriv(ALGO, key, iv);

    const encrypted = Buffer.concat([
        cipher.update(plaintext, 'utf8'),
        cipher.final(),
    ]);
    const authTag = cipher.getAuthTag();

    return [
        iv.toString('base64'),
        authTag.toString('base64'),
        encrypted.toString('base64'),
    ].join(':');
}

/**
 * 암호화된 Base64 문자열 → 평문
 * 실패 시 null 반환
 */
export function decryptApiKey(encrypted: string): string | null {
    try {
        const [ivB64, authTagB64, ciphertextB64] = encrypted.split(':');
        const key = getKey();
        const iv = Buffer.from(ivB64, 'base64');
        const authTag = Buffer.from(authTagB64, 'base64');
        const ciphertext = Buffer.from(ciphertextB64, 'base64');

        const decipher = crypto.createDecipheriv(ALGO, key, iv);
        decipher.setAuthTag(authTag);

        return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
    } catch {
        return null;
    }
}

/**
 * 저장용: null/undefined 허용
 */
export function encryptIfPresent(value: string | null | undefined): string | null {
    if (!value?.trim()) return null;
    return encryptApiKey(value.trim());
}

export function decryptIfPresent(value: string | null | undefined): string | null {
    if (!value) return null;
    return decryptApiKey(value);
}
