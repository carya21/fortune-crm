'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminLoginPage() {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });
            const data = await res.json();
            if (!res.ok) { setError(data.error || '로그인에 실패했습니다.'); return; }
            router.push(`/admin/${data.storeSlug}`);
        } catch {
            setError('네트워크 오류가 발생했습니다.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen cosmic-bg flex items-center justify-center p-4">
            <div className="stars" />
            <div className="stars2" />
            <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 400 }}>
                <div style={{ textAlign: 'center', marginBottom: 32 }}>
                    <div style={{ fontSize: 48 }}>🏪</div>
                    <h1 style={{ fontSize: 24, fontWeight: 'bold', color: 'white', marginTop: 12, marginBottom: 4 }}>
                        관리자 로그인
                    </h1>
                    <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>운세 CRM 관리자 페이지</p>
                </div>

                <div className="card" style={{ padding: 32 }}>
                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label className="form-label">이메일</label>
                            <input type="email" className="form-input" placeholder="admin@restaurant.com"
                                value={email} onChange={e => setEmail(e.target.value)} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">비밀번호</label>
                            <input type="password" className="form-input" placeholder="비밀번호를 입력하세요"
                                value={password} onChange={e => setPassword(e.target.value)} required />
                        </div>
                        {error && (
                            <div style={{
                                color: '#f43f5e', fontSize: 14, padding: '8px 12px',
                                background: 'rgba(244,63,94,0.1)', borderRadius: 8, marginBottom: 16
                            }}>
                                ⚠️ {error}
                            </div>
                        )}
                        <button type="submit" className="btn btn-primary btn-lg btn-full" disabled={loading}>
                            {loading ? '로그인 중...' : '🔐 로그인'}
                        </button>
                    </form>
                    <p style={{ textAlign: 'center', marginTop: 16, fontSize: 14, color: 'var(--text-muted)' }}>
                        아직 계정이 없으신가요?{' '}
                        <a href="/onboard" style={{ color: 'var(--accent-purple)' }}>매장 등록</a>
                    </p>
                </div>
            </div>
        </div>
    );
}
