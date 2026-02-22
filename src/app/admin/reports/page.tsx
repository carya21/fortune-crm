'use client';

import { useEffect, useState } from 'react';

interface KPI {
    totalCustomers: number;
    activeCustomers: number;
    marketingAgreed: number;
    marketingRate: number;
    birthdayCount: number;
    todayFortunes: number;
    totalMessages: number;
    sentMessages: number;
    failedMessages: number;
    pendingMessages: number;
    optedOut: number;
    optOutRate: number;
}

export default function AdminReports() {
    const [kpi, setKpi] = useState<KPI | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await fetch('/api/admin/stats');
                const data = await res.json();
                setKpi(data.kpi);
            } catch {
                console.error('Failed to load stats');
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, []);

    if (loading) {
        return (
            <div>
                <div className="admin-header">
                    <h1>📈 리포트</h1>
                    <p>로딩 중...</p>
                </div>
                <div className="spinner" />
            </div>
        );
    }

    const sendRate = kpi && kpi.totalMessages > 0
        ? Math.round((kpi.sentMessages / kpi.totalMessages) * 100)
        : 0;

    const failRate = kpi && kpi.totalMessages > 0
        ? Math.round((kpi.failedMessages / kpi.totalMessages) * 100)
        : 0;

    return (
        <div>
            <div className="admin-header">
                <h1>📈 리포트</h1>
                <p>주요 성과 지표를 확인합니다</p>
            </div>

            {/* 고객 지표 */}
            <div className="card" style={{ marginBottom: 24 }}>
                <h3 style={{ marginBottom: 20, fontSize: 18 }}>👥 고객 지표</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 20 }}>
                    <div>
                        <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>총 가입자</div>
                        <div style={{ fontSize: 28, fontWeight: 800, fontFamily: 'var(--font-display)' }}>{kpi?.totalCustomers ?? 0}</div>
                    </div>
                    <div>
                        <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>활성 고객</div>
                        <div style={{ fontSize: 28, fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--accent-emerald)' }}>{kpi?.activeCustomers ?? 0}</div>
                    </div>
                    <div>
                        <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>마케팅 동의율</div>
                        <div style={{ fontSize: 28, fontWeight: 800, fontFamily: 'var(--font-display)', color: (kpi?.marketingRate ?? 0) >= 50 ? 'var(--accent-emerald)' : 'var(--accent-amber)' }}>
                            {kpi?.marketingRate ?? 0}%
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>목표: 50% 이상</div>
                    </div>
                    <div>
                        <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>수신거부율</div>
                        <div style={{ fontSize: 28, fontWeight: 800, fontFamily: 'var(--font-display)', color: (kpi?.optOutRate ?? 0) <= 2 ? 'var(--accent-emerald)' : 'var(--accent-rose)' }}>
                            {kpi?.optOutRate ?? 0}%
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>목표: 2% 이하</div>
                    </div>
                </div>
            </div>

            {/* 발송 지표 */}
            <div className="card" style={{ marginBottom: 24 }}>
                <h3 style={{ marginBottom: 20, fontSize: 18 }}>📨 발송 지표</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 20 }}>
                    <div>
                        <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>총 발송</div>
                        <div style={{ fontSize: 28, fontWeight: 800, fontFamily: 'var(--font-display)' }}>{kpi?.totalMessages ?? 0}</div>
                    </div>
                    <div>
                        <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>발송 성공률</div>
                        <div style={{ fontSize: 28, fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--accent-emerald)' }}>{sendRate}%</div>
                    </div>
                    <div>
                        <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>실패율</div>
                        <div style={{ fontSize: 28, fontWeight: 800, fontFamily: 'var(--font-display)', color: failRate > 5 ? 'var(--accent-rose)' : 'var(--accent-emerald)' }}>{failRate}%</div>
                    </div>
                    <div>
                        <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>대기 중</div>
                        <div style={{ fontSize: 28, fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--accent-amber)' }}>{kpi?.pendingMessages ?? 0}</div>
                    </div>
                </div>
            </div>

            {/* 성공 기준 달성 현황 */}
            <div className="card">
                <h3 style={{ marginBottom: 20, fontSize: 18 }}>🎯 성공 기준 달성 현황</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {[
                        { label: '마케팅 동의율 50% 이상', value: kpi?.marketingRate ?? 0, target: 50, achieved: (kpi?.marketingRate ?? 0) >= 50 },
                        { label: '수신거부율 2% 이하', value: kpi?.optOutRate ?? 0, target: 2, achieved: (kpi?.optOutRate ?? 0) <= 2 },
                    ].map((item, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-md)' }}>
                            <div>
                                <div style={{ fontWeight: 500, marginBottom: 4 }}>{item.label}</div>
                                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>현재: {item.value}%</div>
                            </div>
                            <span className={`badge ${item.achieved ? 'badge-emerald' : 'badge-rose'}`}>
                                {item.achieved ? '✅ 달성' : '❌ 미달성'}
                            </span>
                        </div>
                    ))}

                    {/* Progress bars */}
                    <div style={{ marginTop: 8 }}>
                        <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 8 }}>마케팅 동의율</div>
                        <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: 'var(--radius-full)', overflow: 'hidden', height: 8 }}>
                            <div style={{
                                width: `${Math.min(100, (kpi?.marketingRate ?? 0))}%`,
                                height: '100%',
                                background: (kpi?.marketingRate ?? 0) >= 50 ? 'var(--accent-emerald)' : 'var(--gradient-fortune)',
                                borderRadius: 'var(--radius-full)',
                                transition: 'width 1s ease',
                            }} />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
