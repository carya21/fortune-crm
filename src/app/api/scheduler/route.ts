import { NextResponse } from 'next/server';
import { runDailyScheduler } from '@/lib/scheduler';

export async function POST() {
    try {
        const result = await runDailyScheduler();

        return NextResponse.json({
            success: true,
            result,
            message: `생일: ${result.birthdayJobs}건, 30일: ${result.join30Jobs}건, 리마인드: ${result.reminderJobs}건 생성 (스킵: ${result.skipped}건)`,
        });
    } catch (error) {
        console.error('Scheduler error:', error);
        return NextResponse.json({ error: '스케줄러 실행에 실패했습니다.' }, { status: 500 });
    }
}
