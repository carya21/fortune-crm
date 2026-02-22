import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendSms, SmsTemplates } from '@/lib/sms';
import { decryptIfPresent } from '@/lib/crypto';

/**
 * POST /api/sms/send
 * 개별 메시지 발송 API (관리자 전용)
 * Body: { jobId }  - MessageJob ID를 받아 발송 처리
 */
export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { jobId } = body;

        if (!jobId) {
            return NextResponse.json({ error: 'jobId가 필요합니다.' }, { status: 400 });
        }

        const job = await prisma.messageJob.findUnique({
            where: { id: jobId },
            include: { customer: true, store: true },
        });

        if (!job) {
            return NextResponse.json({ error: '메시지 작업을 찾을 수 없습니다.' }, { status: 404 });
        }

        if (job.deliveryStatus !== 'pending') {
            return NextResponse.json({
                error: `이미 처리된 메시지입니다. (상태: ${job.deliveryStatus})`,
            }, { status: 409 });
        }

        const dsApiKey = decryptIfPresent(job.store.dsApiKeyEnc);
        const dsUserId = decryptIfPresent(job.store.dsUserIdEnc);
        if (!dsUserId || !dsApiKey || !job.store.dsSender) {
            await prisma.messageJob.update({
                where: { id: jobId },
                data: { deliveryStatus: 'failed', failReason: '매장 발송 설정 누락 (API 키 등)' },
            });
            return NextResponse.json({ error: '매장의 문자 전송 설정이 완료되지 않았습니다.' }, { status: 400 });
        }

        if (!job.customer.marketingAgree) {
            await prisma.messageJob.update({
                where: { id: jobId },
                data: { deliveryStatus: 'cancelled', failReason: '마케팅 미동의' },
            });
            return NextResponse.json({ message: '수신거부 고객 — 발송 취소' });
        }

        // 메시지 내용 결정 (저장된 messageBody 우선, 없으면 타입별 템플릿)
        let messageBody = job.messageBody;
        if (!messageBody) {
            const { customerName = '고객' } = job.customer;
            const fortune = await prisma.fortune.findFirst({
                where: { customerId: job.customerId },
                orderBy: { generatedAt: 'desc' },
            });

            switch (job.messageType) {
                case 'birthday':
                    messageBody = job.customer.marketingAgree
                        ? SmsTemplates.adBirthday(customerName, fortune?.luckyMenu || '추천 메뉴')
                        : SmsTemplates.birthday(customerName, fortune?.luckyMenu || '추천 메뉴');
                    break;
                case 'join_30':
                    messageBody = SmsTemplates.join30(customerName);
                    break;
                case 'fortune_remind':
                    messageBody = SmsTemplates.fortuneRemind(customerName);
                    break;
                default:
                    messageBody = `[${job.store.storeName}] 안녕하세요, ${customerName}님!`;
            }
        }

        // 발송
        const result = await sendSms({
            to: job.customer.phoneNumberE164,
            message: messageBody,
            isAd: job.messageType === 'birthday' || job.messageType === 'promo',
            credentials: {
                userId: dsUserId,
                apiKey: dsApiKey,
                sender: job.store.dsSender,
                optOut: job.store.dsOptOut || '080-000-0000',
            },
            storeName: job.store.storeName,
        });

        // 결과 업데이트
        await prisma.messageJob.update({
            where: { id: jobId },
            data: {
                deliveryStatus: result.success ? 'sent' : 'failed',
                sentAt: result.success ? new Date() : null,
                providerMessageId: result.messageId,
                failReason: result.error || null,
                messageBody,
            },
        });

        // 고객의 lastMessageAt 업데이트
        if (result.success) {
            await prisma.customer.update({
                where: { id: job.customerId },
                data: { lastMessageAt: new Date() },
            });
        }

        return NextResponse.json({
            success: result.success,
            jobId,
            messageId: result.messageId,
            status: result.success ? 'sent' : 'failed',
            error: result.error,
        });
    } catch (error) {
        console.error('SMS send error:', error);
        return NextResponse.json({ error: '서버 오류가 발생했습니다.' }, { status: 500 });
    }
}

/**
 * POST /api/sms/send (batch: 대기 중인 모든 메시지 일괄 발송)
 * Query: ?batch=true
 */
export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);

    // Railway Cron 인증
    const cronSecret = request.headers.get('x-cron-secret');
    if (process.env.CRON_SECRET && cronSecret !== process.env.CRON_SECRET) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const limit = parseInt(searchParams.get('limit') || '50');

    const pendingJobs = await prisma.messageJob.findMany({
        where: {
            deliveryStatus: 'pending',
            scheduledAt: { lte: new Date() }, // 예약 시간 도달한 것만
        },
        include: { customer: true, store: true },
        orderBy: { scheduledAt: 'asc' },
        take: limit,
    });

    let sent = 0, failed = 0, skipped = 0;

    for (const job of pendingJobs) {
        if (!job.customer.marketingAgree || job.customer.status !== 'active') {
            await prisma.messageJob.update({
                where: { id: job.id },
                data: { deliveryStatus: 'cancelled', failReason: '수신거부 또는 비활성' },
            });
            skipped++;
            continue;
        }

        const dsApiKey = decryptIfPresent(job.store.dsApiKeyEnc);
        const dsUserId = decryptIfPresent(job.store.dsUserIdEnc);
        if (!dsUserId || !dsApiKey || !job.store.dsSender) {
            await prisma.messageJob.update({
                where: { id: job.id },
                data: { deliveryStatus: 'failed', failReason: '매장 문자 설정 누락' },
            });
            skipped++;
            continue;
        }

        const messageBody = job.messageBody || SmsTemplates.fortuneRemind(job.customer.customerName);
        const result = await sendSms({
            to: job.customer.phoneNumberE164,
            message: messageBody,
            credentials: {
                userId: dsUserId,
                apiKey: dsApiKey,
                sender: job.store.dsSender,
                optOut: job.store.dsOptOut || '080-000-0000',
            },
            storeName: job.store.storeName,
        });

        await prisma.messageJob.update({
            where: { id: job.id },
            data: {
                deliveryStatus: result.success ? 'sent' : 'failed',
                sentAt: result.success ? new Date() : null,
                providerMessageId: result.messageId,
                failReason: result.error || null,
            },
        });

        if (result.success) {
            sent++;
            await prisma.customer.update({
                where: { id: job.customerId },
                data: { lastMessageAt: new Date() },
            });
        } else {
            failed++;
        }

        // Rate limit 방지 (100ms 간격)
        await new Promise(r => setTimeout(r, 100));
    }

    return NextResponse.json({ sent, failed, skipped, total: pendingJobs.length });
}
