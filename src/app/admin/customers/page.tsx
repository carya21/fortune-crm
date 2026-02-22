'use client';

import { useEffect, useState, useCallback } from 'react';

interface Customer {
    id: string;
    customerName: string;
    phoneNumberE164: string;
    birthDate: string;
    gender: string | null;
    marketingAgree: boolean;
    joinDate: string;
    status: string;
    lastFortuneAt: string | null;
}

export default function AdminCustomers() {
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [marketingFilter, setMarketingFilter] = useState('');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    const fetchCustomers = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (search) params.set('search', search);
            if (statusFilter) params.set('status', statusFilter);
            if (marketingFilter) params.set('marketing', marketingFilter);
            params.set('page', String(page));

            const res = await fetch(`/api/customers?${params}`);
            const data = await res.json();
            setCustomers(data.customers);
            setTotalPages(data.pagination.totalPages);
        } catch {
            console.error('Failed to load customers');
        } finally {
            setLoading(false);
        }
    }, [search, statusFilter, marketingFilter, page]);

    useEffect(() => {
        fetchCustomers();
    }, [fetchCustomers]);

    const maskPhone = (phone: string) => {
        if (phone.length > 8) {
            return phone.substring(0, phone.length - 4).replace(/.{4}$/, '****') + phone.slice(-4);
        }
        return phone;
    };

    return (
        <div>
            <div className="admin-header">
                <h1>👥 고객 관리</h1>
                <p>등록된 고객 정보를 검색하고 관리합니다</p>
            </div>

            <div className="admin-table-wrapper">
                <div className="admin-table-toolbar">
                    <input
                        type="text"
                        className="admin-search"
                        placeholder="이름 또는 전화번호로 검색..."
                        value={search}
                        onChange={e => { setSearch(e.target.value); setPage(1); }}
                        id="customer-search"
                    />
                    <select
                        className="form-select"
                        style={{ width: 'auto', minWidth: 120, padding: '10px 12px', fontSize: 13 }}
                        value={statusFilter}
                        onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
                        id="status-filter"
                    >
                        <option value="">전체 상태</option>
                        <option value="active">활성</option>
                        <option value="opted_out">수신거부</option>
                        <option value="blocked">차단</option>
                    </select>
                    <select
                        className="form-select"
                        style={{ width: 'auto', minWidth: 140, padding: '10px 12px', fontSize: 13 }}
                        value={marketingFilter}
                        onChange={e => { setMarketingFilter(e.target.value); setPage(1); }}
                        id="marketing-filter"
                    >
                        <option value="">마케팅 동의 전체</option>
                        <option value="true">동의</option>
                        <option value="false">미동의</option>
                    </select>
                </div>

                {loading ? (
                    <div style={{ padding: 40 }}>
                        <div className="spinner" />
                    </div>
                ) : (
                    <>
                        <table className="admin-table">
                            <thead>
                                <tr>
                                    <th>이름</th>
                                    <th>전화번호</th>
                                    <th>생년월일</th>
                                    <th>성별</th>
                                    <th>마케팅</th>
                                    <th>가입일</th>
                                    <th>최근 운세</th>
                                    <th>상태</th>
                                </tr>
                            </thead>
                            <tbody>
                                {customers.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
                                            검색 결과가 없습니다
                                        </td>
                                    </tr>
                                ) : (
                                    customers.map(c => (
                                        <tr key={c.id}>
                                            <td className="name-cell">{c.customerName}</td>
                                            <td>{maskPhone(c.phoneNumberE164)}</td>
                                            <td>{c.birthDate}</td>
                                            <td>{c.gender === 'male' ? '남' : c.gender === 'female' ? '여' : '-'}</td>
                                            <td>
                                                <span className={`badge ${c.marketingAgree ? 'badge-emerald' : 'badge-rose'}`}>
                                                    {c.marketingAgree ? '동의' : '미동의'}
                                                </span>
                                            </td>
                                            <td style={{ fontSize: 13 }}>{new Date(c.joinDate).toLocaleDateString('ko-KR')}</td>
                                            <td style={{ fontSize: 13 }}>
                                                {c.lastFortuneAt ? new Date(c.lastFortuneAt).toLocaleDateString('ko-KR') : '-'}
                                            </td>
                                            <td>
                                                <span className={`badge ${c.status === 'active' ? 'badge-emerald' : c.status === 'opted_out' ? 'badge-amber' : 'badge-rose'}`}>
                                                    {c.status === 'active' ? '활성' : c.status === 'opted_out' ? '수신거부' : '차단'}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, padding: 16 }}>
                                <button className="btn btn-ghost btn-sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
                                    ← 이전
                                </button>
                                <span style={{ display: 'flex', alignItems: 'center', fontSize: 13, color: 'var(--text-secondary)' }}>
                                    {page} / {totalPages}
                                </span>
                                <button className="btn btn-ghost btn-sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
                                    다음 →
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
