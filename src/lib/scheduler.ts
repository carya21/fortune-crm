import { prisma } from './prisma';
import { generateIdempotencyKey, formatDate } from './utils';

interface SchedulerResult {
    birthdayJobs: number;
    join30Jobs: number;
    reminderJobs: number;
    skipped: number;
}

export async function runDailyScheduler(): Promise<SchedulerResult> {
    const today = new Date();
    const todayStr = formatDate(today);
    const todayMonth = String(today.getMonth() + 1).padStart(2, '0');
    const todayDay = String(today.getDate()).padStart(2, '0');

    // 3일 전 날짜 (과발송 방지)
    const threeDaysAgo = new Date(today);
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

    // 15일 전 (운세 리마인드)
    const fifteenDaysAgo = new Date(today);
    fifteenDaysAgo.setDate(fifteenDaysAgo.getDate() - 15);

    // 30일 전 (가입 30일)
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const thirtyDaysAgoStr = formatDate(thirtyDaysAgo);

    let birthdayJobs = 0;
    let join30Jobs = 0;
    let reminderJobs = 0;
    let skipped = 0;

    // 마케팅 동의 + 활성 고객 조회
    const eligibleCustomers = await prisma.customer.findMany({
        where: {
            marketingAgree: true,
            status: 'active',
        },
    });

    for (const customer of eligibleCustomers) {
        // 과발송 방지 체크
        if (customer.lastMessageAt && customer.lastMessageAt > threeDaysAgo) {
            skipped++;
            continue;
        }

        // 1. 생일자 체크
        const birthParts = customer.birthDate.split('-');
        if (birthParts[1] === todayMonth && birthParts[2] === todayDay) {
            const key = generateIdempotencyKey(customer.id, 'birthday');
            const exists = await prisma.messageJob.findUnique({ where: { idempotencyKey: key } });
            if (!exists) {
                await prisma.messageJob.create({
                    data: {
                        storeId: customer.storeId,
                        customerId: customer.id,
                        messageType: 'birthday',
                        scheduledAt: today,
                        idempotencyKey: key,
                        deliveryStatus: 'pending',
                    },
                });
                birthdayJobs++;
                continue; // 하루에 한 유형만
            }
        }

        // 2. 가입 30일 체크
        const joinDateStr = formatDate(customer.joinDate);
        if (joinDateStr === thirtyDaysAgoStr) {
            const key = generateIdempotencyKey(customer.id, 'join_30');
            const exists = await prisma.messageJob.findUnique({ where: { idempotencyKey: key } });
            if (!exists) {
                await prisma.messageJob.create({
                    data: {
                        storeId: customer.storeId,
                        customerId: customer.id,
                        messageType: 'join_30',
                        scheduledAt: today,
                        idempotencyKey: key,
                        deliveryStatus: 'pending',
                    },
                });
                join30Jobs++;
                continue;
            }
        }

        // 3. 운세 리마인드 체크
        if (!customer.lastFortuneAt || customer.lastFortuneAt <= fifteenDaysAgo) {
            const key = generateIdempotencyKey(customer.id, 'fortune_remind');
            const exists = await prisma.messageJob.findUnique({ where: { idempotencyKey: key } });
            if (!exists) {
                await prisma.messageJob.create({
                    data: {
                        storeId: customer.storeId,
                        customerId: customer.id,
                        messageType: 'fortune_remind',
                        scheduledAt: today,
                        idempotencyKey: key,
                        deliveryStatus: 'pending',
                    },
                });
                reminderJobs++;
            }
        }
    }

    return { birthdayJobs, join30Jobs, reminderJobs, skipped };
}
