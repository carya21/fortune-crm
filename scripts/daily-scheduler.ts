#!/usr/bin/env tsx
/**
 * Railway 배포용 일일 배치 스케줄러
 *
 * 역할:
 *  1. 생일자 메시지 생성
 *  2. 가입 30일 메시지 생성
 *  3. 운세 리마인드 메시지 생성
 *  4. 대기 중인 메시지 일괄 발송 (다이렉트센드)
 *
 * Railway Cron 설정:
 *   Command: npx tsx scripts/daily-scheduler.ts
 *   Schedule: 0 9 * * *  (매일 오전 9시 KST = UTC 00:00)
 *
 * 로컬 실행:
 *   npx tsx scripts/daily-scheduler.ts
 */

import { PrismaClient } from '@prisma/client';
import { sendSms, SmsTemplates } from '../src/lib/sms';
import { decryptIfPresent } from '../src/lib/crypto';

// dotenv 로드 (로컬 실행 시)
import { config } from 'dotenv';
config({ path: '.env.local' });
config({ path: '.env' });

const prisma = new PrismaClient();

// ──────────────────────────────────────────
// 유틸
// ──────────────────────────────────────────

function getTodayKST(): { month: string; day: string; dateStr: string } {
    const kst = new Date(Date.now() + 9 * 60 * 60 * 1000); // UTC → KST
    const month = String(kst.getUTCMonth() + 1).padStart(2, '0');
    const day = String(kst.getUTCDate()).padStart(2, '0');
    const dateStr = `${kst.getUTCFullYear()}-${month}-${day}`;
    return { month, day, dateStr };
}

function generateIdempotencyKey(type: string, customerId: string, date: string): string {
    return `${type}:${customerId}:${date}`;
}

// ──────────────────────────────────────────
// 1. 생일자 메시지 스케줄 생성
// ──────────────────────────────────────────

async function scheduleBirthdayMessages(today: ReturnType<typeof getTodayKST>) {
    const customers = await prisma.customer.findMany({
        where: { status: 'active', marketingAgree: true },
        include: { store: true },
    });

    const birthdays = customers.filter(c => {
        const parts = c.birthDate.split('-');
        return parts[1] === today.month && parts[2] === today.day;
    });

    let created = 0;
    for (const c of birthdays) {
        const idempotencyKey = generateIdempotencyKey('birthday', c.id, today.dateStr);
        try {
            const fortune = await prisma.fortune.findFirst({
                where: { customerId: c.id },
                orderBy: { generatedAt: 'desc' },
            });

            const messageBody = SmsTemplates.adBirthday(c.customerName, fortune?.luckyMenu || '특선 메뉴');

            await prisma.messageJob.create({
                data: {
                    storeId: c.storeId,
                    customerId: c.id,
                    messageType: 'birthday',
                    channel: 'sms',
                    messageBody,
                    scheduledAt: new Date(),
                    idempotencyKey,
                },
            });
            created++;
        } catch (e: unknown) {
            if ((e as { code?: string })?.code === 'P2002') {
                // 이미 존재: 중복 발송 방지
            } else {
                console.error(`[Birthday] ${c.customerName} 오류:`, e);
            }
        }
    }

    return created;
}

// ──────────────────────────────────────────
// 2. 가입 30일 메시지 스케줄 생성
// ──────────────────────────────────────────

async function scheduleJoin30Messages(today: ReturnType<typeof getTodayKST>) {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const thirtyOneDaysAgo = new Date();
    thirtyOneDaysAgo.setDate(thirtyOneDaysAgo.getDate() - 31);

    const customers = await prisma.customer.findMany({
        where: {
            status: 'active',
            marketingAgree: true,
            joinDate: {
                gte: thirtyOneDaysAgo,
                lte: thirtyDaysAgo,
            },
        },
        include: { store: true },
    });

    let created = 0;
    for (const c of customers) {
        const idempotencyKey = generateIdempotencyKey('join30', c.id, today.dateStr);
        try {
            const messageBody = SmsTemplates.join30(c.customerName);
            await prisma.messageJob.create({
                data: {
                    storeId: c.storeId,
                    customerId: c.id,
                    messageType: 'join_30',
                    channel: 'sms',
                    messageBody,
                    scheduledAt: new Date(),
                    idempotencyKey,
                },
            });
            created++;
        } catch (e: unknown) {
            if ((e as { code?: string })?.code !== 'P2002') {
                console.error(`[Join30] ${c.customerName} 오류:`, e);
            }
        }
    }

    return created;
}

// ──────────────────────────────────────────
// 3. 운세 리마인드 메시지 스케줄 생성
// ──────────────────────────────────────────

async function scheduleFortuneReminders(today: ReturnType<typeof getTodayKST>) {
    const fifteenDaysAgo = new Date();
    fifteenDaysAgo.setDate(fifteenDaysAgo.getDate() - 15);

    const customers = await prisma.customer.findMany({
        where: {
            status: 'active',
            marketingAgree: true,
            OR: [
                { lastFortuneAt: { lte: fifteenDaysAgo } },
                { lastFortuneAt: null },
            ],
        },
        include: { store: true },
    });

    // 최근 3일 내 발송한 고객 제외
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

    let created = 0;
    for (const c of customers) {
        if (c.lastMessageAt && c.lastMessageAt > threeDaysAgo) continue;

        const idempotencyKey = generateIdempotencyKey('remind', c.id, today.dateStr);
        try {
            const messageBody = SmsTemplates.fortuneRemind(c.customerName);
            await prisma.messageJob.create({
                data: {
                    storeId: c.storeId,
                    customerId: c.id,
                    messageType: 'fortune_remind',
                    channel: 'sms',
                    messageBody,
                    scheduledAt: new Date(),
                    idempotencyKey,
                },
            });
            created++;
        } catch (e: unknown) {
            if ((e as { code?: string })?.code !== 'P2002') {
                console.error(`[Remind] ${c.customerName} 오류:`, e);
            }
        }
    }

    return created;
}

// ──────────────────────────────────────────
// 4. 대기 메시지 일괄 발송
// ──────────────────────────────────────────

async function processPendingMessages() {
    const pendingJobs = await prisma.messageJob.findMany({
        where: {
            deliveryStatus: 'pending',
            scheduledAt: { lte: new Date() },
        },
        include: { customer: true, store: true },
        orderBy: { scheduledAt: 'asc' },
        take: 200, // 회당 최대 200건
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
                data: { deliveryStatus: 'failed', failReason: '매장 발송 설정 누락 (API 키 등)' },
            });
            skipped++;
            continue;
        }

        const message = job.messageBody || SmsTemplates.fortuneRemind(job.customer.customerName);
        const result = await sendSms({
            to: job.customer.phoneNumberE164,
            message,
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
            console.error(`[SMS] 발송 실패 (${job.customer.customerName}):`, result.error);
        }

        // 100ms 딜레이 (Rate limit 방지)
        await new Promise(r => setTimeout(r, 100));
    }

    return { sent, failed, skipped };
}

// ──────────────────────────────────────────
// 메인
// ──────────────────────────────────────────

async function main() {
    const startAt = Date.now();
    const today = getTodayKST();

    console.log(`\n🔮 [운세 CRM 스케줄러] 시작: ${today.dateStr} KST`);
    console.log('='.repeat(50));

    try {
        // Step 1: 메시지 스케줄 생성
        const [birthdayCount, join30Count, remindCount] = await Promise.all([
            scheduleBirthdayMessages(today),
            scheduleJoin30Messages(today),
            scheduleFortuneReminders(today),
        ]);

        console.log(`✅ 생일 메시지 생성:     ${birthdayCount}건`);
        console.log(`✅ 가입 30일 생성:       ${join30Count}건`);
        console.log(`✅ 운세 리마인드 생성:   ${remindCount}건`);
        console.log(`📋 총 생성:              ${birthdayCount + join30Count + remindCount}건`);
        console.log('─'.repeat(50));

        // Step 2: 발송
        const { sent, failed, skipped } = await processPendingMessages();

        console.log(`📨 발송 성공: ${sent}건`);
        console.log(`❌ 발송 실패: ${failed}건`);
        console.log(`⏭️  발송 스킵: ${skipped}건`);
        console.log('='.repeat(50));
        console.log(`✨ 완료 (소요시간: ${((Date.now() - startAt) / 1000).toFixed(1)}s)\n`);

        process.exit(0);
    } catch (error) {
        console.error('스케줄러 오류:', error);
        process.exit(1);
    } finally {
        await prisma.$disconnect();
    }
}

main();
