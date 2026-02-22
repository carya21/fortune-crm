/**
 * 다이렉트센드 (directsend.co.kr) SMS 발송 라이브러리
 *
 * 환경변수:
 *   DIRECTSEND_USER_ID   - 다이렉트센드 계정 ID
 *   DIRECTSEND_API_KEY   - API Key (마이페이지 > 사용자 설정 > API Key 발급)
 *   DIRECTSEND_SENDER    - 발신 번호 (사전 등록 필수)
 *   DIRECTSEND_OPT_OUT   - 080 무료 수신거부 번호 (광고 문자 필수)
 *
 * 광고성 문자 법적 필수 요건 (정보통신망법):
 *  - 앞에 "(광고)" 표시
 *  - 업체명 / 연락처
 *  - 무료 수신거부 번호 (080-XXXX-XXXX)
 */

const DIRECTSEND_ENDPOINT = 'https://directsend.co.kr/index.php/api_v2/sms_send';

// ──────────────────────────────────────────
// 타입
// ──────────────────────────────────────────

export interface SmsPayload {
    to: string;          // 수신자 전화번호 (E.164 또는 01012345678)
    message: string;     // 문자 내용
    isAd?: boolean;      // 광고성 문자 여부 (기본: false)
    title?: string;      // LMS/MMS 제목 (80자 초과 시 자동 LMS 전환)
    credentials: {       // 매장별 다이렉트센드 자격 증명
        userId: string;
        apiKey: string;
        sender: string;
        optOut: string;
    };
    storeName?: string;  // 매장명 (광고 문자에 사용)
}

export interface SmsResult {
    success: boolean;
    messageId?: string;
    error?: string;
    raw?: unknown;
}

export interface BulkSmsPayload {
    messages: Array<{
        to: string;
        message: string;
    }>;
    isAd?: boolean;
    credentials: {
        userId: string;
        apiKey: string;
        sender: string;
        optOut: string;
    };
    storeName?: string;
}

// ──────────────────────────────────────────
// 유틸
// ──────────────────────────────────────────

/**
 * E.164 (+821012345678) → 0으로 시작하는 한국 번호 (01012345678)
 */
function normalizeKoreanPhone(phone: string): string {
    if (phone.startsWith('+82')) {
        return '0' + phone.slice(3).replace(/\D/g, '');
    }
    return phone.replace(/\D/g, '');
}

/**
 * 광고 문자 법적 고지 문구 추가
 */
function wrapAdText(message: string, optOut: string, senderName = 'Mr. 곽 식당'): string {
    return `(광고) ${senderName}\n${message}\n\n무료거부 ${optOut}`;
}

// ──────────────────────────────────────────
// 단건 발송
// ──────────────────────────────────────────

export async function sendSms(payload: SmsPayload): Promise<SmsResult> {
    const { userId, apiKey, sender, optOut } = payload.credentials;

    if (!userId || !apiKey || !sender) {
        console.warn('[SMS] 매장 다이렉트센드 정보 누락 — 발송 스킵');
        return { success: false, error: 'Store SMS credentials not configured' };
    }

    const to = normalizeKoreanPhone(payload.to);
    const storeName = payload.storeName || 'Mr. 곽 식당';
    const message = payload.isAd ? wrapAdText(payload.message, optOut || '080-000-0000', storeName) : payload.message;
    const isLms = message.length > 80;

    // 다이렉트센드 API v2 요청 형식
    const body = {
        user_id: userId,
        api_key: apiKey,
        sender: normalizeKoreanPhone(sender),
        receiver: to,
        msg: message,
        ...(isLms && payload.title ? { title: payload.title } : {}),
        // LMS: 긴 문자 자동 처리 (다이렉트센드가 자동으로 처리)
    };

    try {
        const response = await fetch(DIRECTSEND_ENDPOINT, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json; charset=utf-8',
                Accept: 'application/json',
            },
            body: JSON.stringify(body),
        });

        const raw = await response.json().catch(() => response.text());

        // 다이렉트센드 응답 코드:
        //   1000: 성공, 2xxx/3xxx: 실패
        const isSuccess = response.ok && (raw as { code?: number })?.code === 1000;

        return {
            success: isSuccess,
            messageId: (raw as { message_id?: string })?.message_id,
            error: isSuccess ? undefined : JSON.stringify(raw),
            raw,
        };
    } catch (err) {
        console.error('[SMS] 전송 실패:', err);
        return { success: false, error: String(err) };
    }
}

// ──────────────────────────────────────────
// 대량 발송 (최대 1,000건 / 요청)
// ──────────────────────────────────────────

export async function sendBulkSms(payload: BulkSmsPayload): Promise<SmsResult[]> {
    const CHUNK_SIZE = 100; // 한 번에 100건씩 나눔 (서버 부하 방지)
    const results: SmsResult[] = [];

    for (let i = 0; i < payload.messages.length; i += CHUNK_SIZE) {
        const chunk = payload.messages.slice(i, i + CHUNK_SIZE);
        const settled = await Promise.allSettled(
            chunk.map(m => sendSms({
                to: m.to,
                message: m.message,
                isAd: payload.isAd,
                credentials: payload.credentials,
                storeName: payload.storeName
            }))
        );
        for (const s of settled) {
            results.push(s.status === 'fulfilled' ? s.value : { success: false, error: String(s.reason) });
        }

        // 청크 간 딜레이 (rate limit 방지)
        if (i + CHUNK_SIZE < payload.messages.length) {
            await new Promise(r => setTimeout(r, 500));
        }
    }

    return results;
}

// ──────────────────────────────────────────
// 메시지 템플릿
// ──────────────────────────────────────────

export const SmsTemplates = {
    birthday: (name: string, menu: string): string =>
        `[Mr. 곽 식당] 🎂 ${name}님, 생일 축하드려요!\n오늘 하루 특별한 행운이 가득하길 바랍니다.\n오늘의 행운 메뉴는 "${menu}"입니다 🍀\n지금 방문하시면 특별 혜택을 드려요!`,

    join30: (name: string): string =>
        `[Mr. 곽 식당] ${name}님, 가입 30일이 됐어요!\n오늘의 운세를 다시 확인해보세요 🔮\n새로운 행운 메뉴가 준비됐습니다.`,

    fortuneRemind: (name: string): string =>
        `[Mr. 곽 식당] 🌟 ${name}님, 요즘 운세는 어떠세요?\n새 운세를 확인하고 오늘의 행운 메뉴를 받아보세요!`,

    adBirthday: (name: string, menu: string): string =>
        `🎂 ${name}님 생일 축하드려요! Mr. 곽 식당이 준비한 특별 혜택을 확인하세요.\n오늘의 행운 메뉴 "${menu}" 10% 할인쿠폰을 드립니다!`,
};
