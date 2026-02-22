import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { verifyToken } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

interface LayoutProps {
    children: React.ReactNode;
    params: Promise<{ storeSlug: string }>;
}

export default async function AdminStoreLayout({ children, params }: LayoutProps) {
    const { storeSlug } = await params;

    const decodedSlug = decodeURIComponent(storeSlug);

    // JWT 검증
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token')?.value;
    if (!token) redirect('/admin/login');

    const payload = verifyToken(token);
    if (!payload || payload.storeSlug !== decodedSlug) redirect('/admin/login');

    const store = await prisma.store.findUnique({
        where: { storeSlug: decodedSlug },
        select: { storeName: true, storeSlug: true, logoEmoji: true },
    });
    if (!store) redirect('/admin/login');

    const navLinks = [
        { href: `/admin/${decodedSlug}`, label: '📊 대시보드' },
        { href: `/admin/${decodedSlug}/customers`, label: '👥 고객 관리' },
        { href: `/admin/${decodedSlug}/messages`, label: '📨 발송 관리' },
        { href: `/admin/${decodedSlug}/qrcode`, label: '📱 QR 코드' },
        { href: `/admin/${decodedSlug}/settings`, label: '⚙️ 설정' },
    ];

    return (
        <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
            {/* 사이드바 */}
            <aside style={{
                width: 220, background: 'var(--bg-card)', borderRight: '1px solid var(--border-color)',
                padding: '24px 0', display: 'flex', flexDirection: 'column', flexShrink: 0,
            }}>
                <div style={{ padding: '0 20px 24px', borderBottom: '1px solid var(--border-color)' }}>
                    <div style={{ fontSize: 28, marginBottom: 4 }}>{store.logoEmoji}</div>
                    <div style={{ color: 'white', fontWeight: 'bold', fontSize: 14 }}>{store.storeName}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>운세 CRM</div>
                </div>

                <nav style={{ padding: '16px 12px', flex: 1 }}>
                    {navLinks.map(link => (
                        <a key={link.href} href={link.href} style={{
                            display: 'block', padding: '10px 12px', borderRadius: 8, marginBottom: 4,
                            color: 'var(--text-secondary)', fontSize: 14, textDecoration: 'none',
                            transition: 'all 0.2s',
                        }}
                            className="admin-nav-link">
                            {link.label}
                        </a>
                    ))}
                </nav>

                <div style={{ padding: '16px 12px', borderTop: '1px solid var(--border-color)' }}>
                    <a href={`/s/${decodedSlug}`} target="_blank" style={{
                        display: 'block', padding: '8px 12px', borderRadius: 8,
                        color: 'var(--accent-purple)', fontSize: 13, textDecoration: 'none', marginBottom: 8,
                    }}>
                        🔮 고객 페이지로
                    </a>
                    <form action="/api/auth/logout" method="POST">
                        <button type="submit" style={{
                            width: '100%', padding: '8px 12px', borderRadius: 8,
                            background: 'transparent', border: '1px solid var(--border-color)',
                            color: 'var(--text-muted)', fontSize: 13, cursor: 'pointer',
                        }}>
                            🚪 로그아웃
                        </button>
                    </form>
                </div>
            </aside>

            {/* 메인 */}
            <main style={{ flex: 1, overflow: 'auto', padding: 32 }}>
                {children}
            </main>
        </div>
    );
}
