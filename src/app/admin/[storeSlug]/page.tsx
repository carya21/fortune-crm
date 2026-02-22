import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { redirect } from 'next/navigation';

interface PageProps { params: Promise<{ storeSlug: string }> }

export default async function AdminDashboardPage({ params }: PageProps) {
    const { storeSlug } = await params;
    const decodedSlug = decodeURIComponent(storeSlug);

    const cookieStore = await cookies();
    const payload = verifyToken(cookieStore.get('admin_token')?.value || '');
    if (!payload || payload.storeSlug !== decodedSlug) redirect('/admin/login');

    const storeId = payload.storeId;
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0]; // YYYY-MM-DD
    const todayMonth = String(today.getMonth() + 1).padStart(2, '0');
    const todayDay = String(today.getDate()).padStart(2, '0');
    const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [
        totalCustomers, activeCustomers, marketingCustomers,
        todayFortunes, recentCustomers, pendingMessages, sentMessages,
    ] = await Promise.all([
        prisma.customer.count({ where: { storeId } }),
        prisma.customer.count({ where: { storeId, status: 'active' } }),
        prisma.customer.count({ where: { storeId, marketingAgree: true } }),
        prisma.fortune.count({ where: { storeId, generatedAt: { gte: new Date(todayStr) } } }),
        prisma.customer.findMany({
            where: { storeId }, orderBy: { joinDate: 'desc' }, take: 5,
        }),
        prisma.messageJob.count({ where: { storeId, deliveryStatus: 'pending' } }),
        prisma.messageJob.count({ where: { storeId, deliveryStatus: 'sent' } }),
    ]);

    // 오늘 생일자
    const allCustomers = await prisma.customer.findMany({ where: { storeId, status: 'active' }, select: { customerName: true, birthDate: true } });
    const todayBirthdays = allCustomers.filter(c => {
        const parts = c.birthDate.split('-');
        return parts[1] === todayMonth && parts[2] === todayDay;
    });

    const marketingRate = totalCustomers > 0 ? Math.round((marketingCustomers / totalCustomers) * 100) : 0;

    const kpis = [
        { label: '총 가입자', value: totalCustomers, sub: `활성: ${activeCustomers}`, icon: '👥' },
        { label: '마케팅 동의율', value: `${marketingRate}%`, sub: `${marketingCustomers}명 동의`, icon: '📱' },
        { label: '오늘 생일자', value: todayBirthdays.length, sub: '', icon: '🎂' },
        { label: '오늘 운세 생성', value: todayFortunes, sub: '', icon: '🔮' },
        { label: '발송 완료', value: sentMessages, sub: `대기: ${pendingMessages}`, icon: '📨' },
    ];

    return (
        <div>
            <h1 style={{ fontSize: 28, fontWeight: 'bold', color: 'white', marginBottom: 8 }}>📊 대시보드</h1>
            <p style={{ color: 'var(--text-muted)', marginBottom: 32 }}>오늘의 CRM 현황을 확인하세요</p>

            {/* KPI 카드 */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16, marginBottom: 32 }}>
                {kpis.map(kpi => (
                    <div key={kpi.label} className="card" style={{ padding: 20 }}>
                        <div style={{ fontSize: 28, marginBottom: 8 }}>{kpi.icon}</div>
                        <div style={{ fontSize: 32, fontWeight: 'bold', color: 'white' }}>{kpi.value}</div>
                        <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>{kpi.label}</div>
                        {kpi.sub && <div style={{ color: 'var(--accent-green)', fontSize: 11, marginTop: 4 }}>{kpi.sub}</div>}
                    </div>
                ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
                {/* 오늘 생일자 */}
                <div className="card" style={{ padding: 24 }}>
                    <h2 style={{ fontSize: 16, fontWeight: 'bold', color: 'white', marginBottom: 16 }}>🎂 오늘 생일 고객</h2>
                    {todayBirthdays.length === 0 ? (
                        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>오늘 생일자 없음</p>
                    ) : (
                        todayBirthdays.map(c => (
                            <div key={c.customerName} style={{ padding: '8px 0', borderBottom: '1px solid var(--border-color)', color: 'white', fontSize: 14 }}>
                                🎉 {c.customerName}
                            </div>
                        ))
                    )}
                </div>

                {/* QR 코드 바로가기 */}
                <div className="card" style={{ padding: 24 }}>
                    <h2 style={{ fontSize: 16, fontWeight: 'bold', color: 'white', marginBottom: 16 }}>📱 QR 코드</h2>
                    <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 16 }}>
                        고객 접속 URL:<br />
                        <code style={{ color: 'var(--accent-purple)', fontSize: 12 }}>/s/{decodedSlug}</code>
                    </p>
                    <a href={`/admin/${decodedSlug}/qrcode`} className="btn btn-primary" style={{ fontSize: 14, padding: '8px 16px' }}>
                        📱 QR 코드 다운로드
                    </a>
                </div>
            </div>

            {/* 최근 가입 고객 */}
            <div className="card" style={{ marginTop: 24, padding: 24 }}>
                <h2 style={{ fontSize: 16, fontWeight: 'bold', color: 'white', marginBottom: 16 }}>👥 최근 가입 고객</h2>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                        <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                            {['이름', '전화번호', '생년월일', '마케팅 동의', '가입일'].map(h => (
                                <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: 12, fontWeight: 'normal' }}>{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {recentCustomers.map(c => (
                            <tr key={c.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                <td style={{ padding: '10px 12px', color: 'white', fontSize: 14 }}>{c.customerName}</td>
                                <td style={{ padding: '10px 12px', color: 'var(--text-muted)', fontSize: 13 }}>
                                    {c.phoneNumberE164.replace(/(\+82)(\d{2})(\d{4})(\d{4})/, '+82 $2 ****$4')}
                                </td>
                                <td style={{ padding: '10px 12px', color: 'var(--text-muted)', fontSize: 13 }}>{c.birthDate}</td>
                                <td style={{ padding: '10px 12px' }}>
                                    <span style={{
                                        fontSize: 11, padding: '3px 8px', borderRadius: 4,
                                        background: c.marketingAgree ? 'rgba(52,211,153,0.15)' : 'rgba(244,63,94,0.15)',
                                        color: c.marketingAgree ? '#34d399' : '#f43f5e'
                                    }}>
                                        {c.marketingAgree ? '동의' : '미동의'}
                                    </span>
                                </td>
                                <td style={{ padding: '10px 12px', color: 'var(--text-muted)', fontSize: 13 }}>
                                    {new Date(c.joinDate).toLocaleDateString('ko-KR')}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <div style={{ marginTop: 12, textAlign: 'right' }}>
                    <a href={`/admin/${decodedSlug}/customers`} style={{ color: 'var(--accent-purple)', fontSize: 13 }}>
                        전체 보기 →
                    </a>
                </div>
            </div>
        </div>
    );
}
