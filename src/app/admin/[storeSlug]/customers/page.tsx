import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { redirect } from 'next/navigation';

interface PageProps {
    params: Promise<{ storeSlug: string }>;
    searchParams: Promise<{ search?: string; status?: string; marketing?: string; page?: string }>;
}

export default async function CustomersPage({ params, searchParams }: PageProps) {
    const { storeSlug } = await params;
    const sp = await searchParams;
    const cookieStore = await cookies();
    const payload = verifyToken(cookieStore.get('admin_token')?.value || '');
    if (!payload) redirect('/admin/login');

    const storeId = payload.storeId;
    const search = sp.search || '';
    const status = sp.status || '';
    const marketing = sp.marketing || '';
    const page = parseInt(sp.page || '1');
    const limit = 20;

    const where: Record<string, unknown> = { storeId };
    if (search) where.OR = [{ customerName: { contains: search, mode: 'insensitive' } }, { phoneNumberE164: { contains: search } }];
    if (status) where.status = status;
    if (marketing === 'true') where.marketingAgree = true;
    else if (marketing === 'false') where.marketingAgree = false;

    const [customers, total] = await Promise.all([
        prisma.customer.findMany({ where, orderBy: { joinDate: 'desc' }, skip: (page - 1) * limit, take: limit }),
        prisma.customer.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return (
        <div>
            <h1 style={{ fontSize: 28, fontWeight: 'bold', color: 'white', marginBottom: 8 }}>👥 고객 관리</h1>
            <p style={{ color: 'var(--text-muted)', marginBottom: 24 }}>총 {total}명의 고객</p>

            {/* 검색 필터 */}
            <form method="GET" style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
                <input type="text" name="search" defaultValue={search} className="form-input"
                    placeholder="이름 또는 전화번호" style={{ flex: 1, minWidth: 200 }} />
                <select name="status" defaultValue={status} className="form-select" style={{ width: 140 }}>
                    <option value="">전체 상태</option>
                    <option value="active">활성</option>
                    <option value="opted_out">수신거부</option>
                    <option value="blocked">차단</option>
                </select>
                <select name="marketing" defaultValue={marketing} className="form-select" style={{ width: 140 }}>
                    <option value="">마케팅 전체</option>
                    <option value="true">동의</option>
                    <option value="false">미동의</option>
                </select>
                <button type="submit" className="btn btn-primary" style={{ padding: '10px 20px' }}>검색</button>
                <a href={`/admin/${storeSlug}/customers`} className="btn btn-secondary" style={{ padding: '10px 20px' }}>초기화</a>
            </form>

            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                        <tr style={{ background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid var(--border-color)' }}>
                            {['이름', '전화번호', '생년월일', '별자리', '마케팅', '가입일', '상태'].map(h => (
                                <th key={h} style={{ padding: '12px 16px', textAlign: 'left', color: 'var(--text-muted)', fontSize: 12, fontWeight: 'normal' }}>{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {customers.map(c => (
                            <tr key={c.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                <td style={{ padding: '12px 16px', color: 'white', fontSize: 14 }}>{c.customerName}</td>
                                <td style={{ padding: '12px 16px', color: 'var(--text-muted)', fontSize: 13 }}>
                                    {c.phoneNumberE164.replace(/(\+82)(\d{2})(\d{4})(\d{4})/, '0$2 ****$4')}
                                </td>
                                <td style={{ padding: '12px 16px', color: 'var(--text-muted)', fontSize: 13 }}>{c.birthDate}</td>
                                <td style={{ padding: '12px 16px', color: 'var(--text-muted)', fontSize: 13 }}>
                                    {getZodiacEmoji(c.birthDate)}
                                </td>
                                <td style={{ padding: '12px 16px' }}>
                                    <span style={{
                                        fontSize: 11, padding: '3px 8px', borderRadius: 4,
                                        background: c.marketingAgree ? 'rgba(52,211,153,0.15)' : 'rgba(100,100,100,0.15)',
                                        color: c.marketingAgree ? '#34d399' : '#888'
                                    }}>
                                        {c.marketingAgree ? '동의' : '미동의'}
                                    </span>
                                </td>
                                <td style={{ padding: '12px 16px', color: 'var(--text-muted)', fontSize: 13 }}>
                                    {new Date(c.joinDate).toLocaleDateString('ko-KR')}
                                </td>
                                <td style={{ padding: '12px 16px' }}>
                                    <span style={{
                                        fontSize: 11, padding: '3px 8px', borderRadius: 4,
                                        background: c.status === 'active' ? 'rgba(52,211,153,0.1)' : 'rgba(244,63,94,0.1)',
                                        color: c.status === 'active' ? '#34d399' : '#f43f5e'
                                    }}>
                                        {c.status === 'active' ? '활성' : c.status === 'opted_out' ? '수신거부' : '차단'}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {customers.length === 0 && (
                    <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                        검색 결과가 없습니다.
                    </div>
                )}
            </div>

            {/* 페이지네이션 */}
            {totalPages > 1 && (
                <div style={{ display: 'flex', gap: 8, marginTop: 16, justifyContent: 'center' }}>
                    {Array.from({ length: Math.min(totalPages, 10) }, (_, i) => i + 1).map(p => (
                        <a key={p} href={`?page=${p}&search=${search}&status=${status}&marketing=${marketing}`}
                            style={{
                                padding: '6px 12px', borderRadius: 6, fontSize: 13, textDecoration: 'none',
                                background: p === page ? 'var(--accent-purple)' : 'var(--bg-card)',
                                color: p === page ? 'white' : 'var(--text-muted)',
                                border: '1px solid var(--border-color)',
                            }}>
                            {p}
                        </a>
                    ))}
                </div>
            )}
        </div>
    );
}

function getZodiacEmoji(birthDate: string): string {
    const [, m, d] = birthDate.split('-').map(Number);
    if ((m === 3 && d >= 21) || (m === 4 && d <= 19)) return '♈ 양자리';
    if ((m === 4 && d >= 20) || (m === 5 && d <= 20)) return '♉ 황소';
    if ((m === 5 && d >= 21) || (m === 6 && d <= 20)) return '♊ 쌍둥이';
    if ((m === 6 && d >= 21) || (m === 7 && d <= 22)) return '♋ 게';
    if ((m === 7 && d >= 23) || (m === 8 && d <= 22)) return '♌ 사자';
    if ((m === 8 && d >= 23) || (m === 9 && d <= 22)) return '♍ 처녀';
    if ((m === 9 && d >= 23) || (m === 10 && d <= 22)) return '♎ 천칭';
    if ((m === 10 && d >= 23) || (m === 11 && d <= 21)) return '♏ 전갈';
    if ((m === 11 && d >= 22) || (m === 12 && d <= 21)) return '♐ 사수';
    if ((m === 12 && d >= 22) || (m === 1 && d <= 19)) return '♑ 염소';
    if ((m === 1 && d >= 20) || (m === 2 && d <= 18)) return '♒ 물병';
    return '♓ 물고기';
}
