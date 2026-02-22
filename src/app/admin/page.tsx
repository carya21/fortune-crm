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

interface RecentCustomer {
    id: string;
    name: string;
    phone: string;
    birthDate: string;
    marketingAgree: boolean;
    joinDate: string;
    status: string;
}

interface BirthdayCustomer {
    id: string;
    name: string;
    birthDate: string;
}

export default function AdminDashboard() {
    const [kpi, setKpi] = useState<KPI | null>(null);
    const [recent, setRecent] = useState<RecentCustomer[]>([]);
    const [birthdays, setBirthdays] = useState<BirthdayCustomer[]>([]);
    const [loading, setLoading] = useState(true);
    const [schedulerResult, setSchedulerResult] = useState('');

    useEffect(() => {
        fetchStats();
    }, []);

    const fetchStats = async () => {
        try {
            const res = await fetch('/api/admin/stats');
            const data = await res.json();
            setKpi(data.kpi);
            setRecent(data.recentCustomers);
            setBirthdays(data.birthdayCustomers);
        } catch (e) {
            console.error('Failed to fetch stats:', e);
        } finally {
            setLoading(false);
        }
    };

    const runScheduler = async () => {
        setSchedulerResult('실행 중...');
        try {
            const res = await fetch('/api/scheduler', { method: 'POST' });
            const data = await res.json();
            setSchedulerResult(data.message || '완료');
        } catch {
            setSchedulerResult('실행 실패');
        }
    };

    if (loading) {
        return (
            <div>
                <div className="admin-header">
                    <h1>대시보드</h1>
                    <p>로딩 중...</p>
                </div>
                <div className="spinner" />
            </div>
        );
    }

    const maskPhone = (phone: string) => {
        if (phone.length > 8) {
            return phone.substring(0, phone.length - 4).replace(/.{4}$/, '****') + phone.slice(-4);
        }
        return phone;
    };

    return (
        <div>
            <div className="admin-header">
                <h1>📊 대시보드</h1>
                <p>오늘의 CRM 현황을 확인하세요</p>
            </div>

            {/* KPI Cards */}
            <div className="kpi-grid">
                <div className="kpi-card">
                    <div className="kpi-icon">👥</div>
                    <div className="kpi-value">{kpi?.totalCustomers ?? 0}</div>
                    <div className="kpi-label">총 가입자</div>
                    <div className="kpi-change positive">활성: {kpi?.activeCustomers ?? 0}</div>
                </div>

                <div className="kpi-card">
                    <div className="kpi-icon">📱</div>
                    <div className="kpi-value">{kpi?.marketingRate ?? 0}%</div>
                    <div className="kpi-label">마케팅 동의율</div>
                    <div className="kpi-change positive">{kpi?.marketingAgreed ?? 0}명 동의</div>
                </div>

                <div className="kpi-card">
                    <div className="kpi-icon">🎂</div>
                    <div className="kpi-value">{kpi?.birthdayCount ?? 0}</div>
                    <div className="kpi-label">오늘 생일자</div>
                </div>

                <div className="kpi-card">
                    <div className="kpi-icon">🔮</div>
                    <div className="kpi-value">{kpi?.todayFortunes ?? 0}</div>
                    <div className="kpi-label">오늘 운세 생성</div>
                </div>

                <div className="kpi-card">
                    <div className="kpi-icon">📨</div>
                    <div className="kpi-value">{kpi?.sentMessages ?? 0}</div>
                    <div className="kpi-label">발송 완료</div>
                    <div className="kpi-change">대기: {kpi?.pendingMessages ?? 0}</div>
                </div>

                <div className="kpi-card">
                    <div className="kpi-icon">🚫</div>
                    <div className="kpi-value">{kpi?.optOutRate ?? 0}%</div>
                    <div className="kpi-label">수신거부율</div>
                    <div className={`kpi-change ${(kpi?.optOutRate ?? 0) > 2 ? 'negative' : 'positive'}`}>
                        {(kpi?.optOutRate ?? 0) <= 2 ? '✅ 목표 달성' : '⚠️ 관리 필요'}
                    </div>
                </div>
            </div>

            {/* Action: 스케줄러 실행 */}
            <div className="card" style={{ marginBottom: 24, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                <div>
                    <strong>📅 일일 배치 스케줄러</strong>
                    <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
                        생일자, 가입 30일, 운세 리마인드 메시지를 생성합니다
                    </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    {schedulerResult && (
                        <span style={{ fontSize: 13, color: 'var(--accent-emerald)' }}>{schedulerResult}</span>
                    )}
                    <button className="btn btn-primary btn-sm" onClick={runScheduler} id="run-scheduler-btn">
                        ▶ 실행
                    </button>
                </div>
            </div>

            {/* Birthday Customers */}
            {birthdays.length > 0 && (
                <div className="card" style={{ marginBottom: 24 }}>
                    <h3 style={{ marginBottom: 16, fontSize: 16 }}>🎂 오늘 생일인 고객</h3>
                    {birthdays.map(c => (
                        <div key={c.id} style={{ padding: '8px 0', display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)' }}>
                            <span>{c.name}</span>
                            <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>{c.birthDate}</span>
                        </div>
                    ))}
                </div>
            )}

            {/* Recent Customers */}
            <div className="admin-table-wrapper">
                <div className="admin-table-toolbar">
                    <strong>최근 가입 고객</strong>
                </div>
                <table className="admin-table">
                    <thead>
                        <tr>
                            <th>이름</th>
                            <th>전화번호</th>
                            <th>생년월일</th>
                            <th>마케팅 동의</th>
                            <th>가입일</th>
                            <th>상태</th>
                        </tr>
                    </thead>
                    <tbody>
                        {recent.map(c => (
                            <tr key={c.id}>
                                <td className="name-cell">{c.name}</td>
                                <td>{maskPhone(c.phone)}</td>
                                <td>{c.birthDate}</td>
                                <td>
                                    <span className={`badge ${c.marketingAgree ? 'badge-emerald' : 'badge-rose'}`}>
                                        {c.marketingAgree ? '동의' : '미동의'}
                                    </span>
                                </td>
                                <td style={{ fontSize: 13 }}>{new Date(c.joinDate).toLocaleDateString('ko-KR')}</td>
                                <td>
                                    <span className={`badge ${c.status === 'active' ? 'badge-emerald' : c.status === 'opted_out' ? 'badge-amber' : 'badge-rose'}`}>
                                        {c.status === 'active' ? '활성' : c.status === 'opted_out' ? '수신거부' : '차단'}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
