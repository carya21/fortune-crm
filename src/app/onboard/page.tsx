'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function OnboardPage() {
    const router = useRouter();
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [form, setForm] = useState({
        storeName: '', storeSlug: '', email: '', password: '', confirmPassword: '',
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setForm(prev => ({ ...prev, [name]: value }));
        // storeName 변경 시 slug 자동 생성
        if (name === 'storeName') {
            const slug = value.trim().replace(/\s+/g, '-').replace(/[^\w가-힣ㄱ-ㅎㅏ-ㅣ\-]/g, '');
            setForm(prev => ({ ...prev, storeName: value, storeSlug: slug }));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (form.password !== form.confirmPassword) {
            setError('비밀번호가 일치하지 않습니다.');
            return;
        }
        if (form.password.length < 8) {
            setError('비밀번호는 8자 이상이어야 합니다.');
            return;
        }

        setLoading(true);
        try {
            const res = await fetch('/api/stores', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    storeName: form.storeName,
                    storeSlug: form.storeSlug,
                    email: form.email,
                    password: form.password,
                }),
            });

            const data = await res.json();
            if (!res.ok) { setError(data.error || '가입에 실패했습니다.'); return; }

            // 가입 성공 → 로그인
            const loginRes = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: form.email, password: form.password }),
            });

            if (loginRes.ok) {
                const loginData = await loginRes.json();
                router.push(`/admin/${loginData.storeSlug}`);
            } else {
                router.push('/admin/login');
            }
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
            <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 480 }}>
                <div style={{ textAlign: 'center', marginBottom: 32 }}>
                    <div style={{ fontSize: 56, marginBottom: 12 }}>🔮</div>
                    <h1 style={{ fontSize: 28, fontWeight: 'bold', color: 'white', marginBottom: 8 }}>
                        운세 CRM 시작하기
                    </h1>
                    <p style={{ color: 'var(--text-muted)' }}>
                        우리 매장만의 운세 서비스를 만들어보세요
                    </p>
                </div>

                <div className="card animate-fadeInUp" style={{ padding: 32 }}>
                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label className="form-label">매장 이름 <span className="required">*</span></label>
                            <input type="text" name="storeName" className="form-input"
                                placeholder="예: 똘래미 갈비" value={form.storeName} onChange={handleChange} required />
                            <div className="form-hint">고객에게 표시될 매장 이름입니다</div>
                        </div>

                        <div className="form-group">
                            <label className="form-label">URL 식별자 <span className="required">*</span></label>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span style={{ color: 'var(--text-muted)', fontSize: 13, whiteSpace: 'nowrap' }}>
                                    /s/
                                </span>
                                <input type="text" name="storeSlug" className="form-input"
                                    placeholder="토레미갈비" value={form.storeSlug} onChange={handleChange}
                                    required style={{ flex: 1 }} />
                            </div>
                            <div className="form-hint">
                                고객이 접속할 URL: <strong>앱주소/s/{form.storeSlug || '매장식별자'}</strong>
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label">이메일 <span className="required">*</span></label>
                            <input type="email" name="email" className="form-input"
                                placeholder="owner@restaurant.com" value={form.email} onChange={handleChange} required />
                        </div>

                        <div className="form-group">
                            <label className="form-label">비밀번호 <span className="required">*</span></label>
                            <input type="password" name="password" className="form-input"
                                placeholder="8자 이상" value={form.password} onChange={handleChange}
                                required minLength={8} />
                        </div>

                        <div className="form-group">
                            <label className="form-label">비밀번호 확인 <span className="required">*</span></label>
                            <input type="password" name="confirmPassword" className="form-input"
                                placeholder="비밀번호를 다시 입력하세요" value={form.confirmPassword}
                                onChange={handleChange} required />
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
                            {loading ? '가입 중...' : '🚀 매장 등록하기'}
                        </button>

                        <p style={{ textAlign: 'center', marginTop: 16, fontSize: 14, color: 'var(--text-muted)' }}>
                            이미 계정이 있으신가요?{' '}
                            <a href="/admin/login" style={{ color: 'var(--accent-purple)' }}>로그인</a>
                        </p>
                    </form>
                </div>
            </div>
        </div>
    );
}
