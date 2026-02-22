import crypto from 'crypto';

/**
 * 전화번호를 E.164 형식으로 변환 (한국)
 */
export function formatPhoneE164(phone: string): string {
    const cleaned = phone.replace(/[^0-9]/g, '');
    if (cleaned.startsWith('82')) {
        return `+${cleaned}`;
    }
    if (cleaned.startsWith('0')) {
        return `+82${cleaned.substring(1)}`;
    }
    return `+82${cleaned}`;
}

/**
 * 전화번호 해시 생성
 */
export function hashPhone(phone: string): string {
    return crypto.createHash('sha256').update(phone).digest('hex');
}

/**
 * 전화번호 마스킹 (010-****-5678)
 */
export function maskPhone(phone: string): string {
    const cleaned = phone.replace(/[^0-9]/g, '');
    if (cleaned.length >= 11) {
        return `${cleaned.substring(0, 3)}-****-${cleaned.substring(7)}`;
    }
    return '***-****-****';
}

/**
 * 날짜를 YYYY-MM-DD 형식으로 포맷
 */
export function formatDate(date: Date): string {
    return date.toISOString().split('T')[0];
}

/**
 * 오늘 날짜를 YYYYMMDD 형식으로 반환
 */
export function todayKey(): string {
    const d = new Date();
    return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * idempotency_key 생성
 */
export function generateIdempotencyKey(customerId: string, messageType: string): string {
    return `${customerId}_${messageType}_${todayKey()}`;
}
