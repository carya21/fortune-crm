'use client';

import { useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';

function RegisterForm() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [ageWarning, setAgeWarning] = useState(false);

    const [form, setForm] = useState({
        name: '',
        birthDate: '',
        phone: '',
        gender: '',
        birthTime: '',
        serviceConsent: false,
        marketingConsent: false,
    });

    const source = searchParams.get('source') || 'direct';
    const campaign = searchParams.get('campaign') || '';
    const store = searchParams.get('store') || 'store_001';

    const checkAge = (birthDate: string) => {
        if (!birthDate) return;
        const birth = new Date(birthDate);
        const today = new Date();
        let age = today.getFullYear() - birth.getFullYear();
        const m = today.getMonth() - birth.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
        setAgeWarning(age < 14);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        const checked = (e.target as HTMLInputElement).checked;
        setForm(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value,
        }));
        if (name === 'birthDate') checkAge(value);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (!form.serviceConsent) {
            setError('서비스 이용을 위해 개인정보 처리 동의가 필요합니다.');
            return;
        }

        if (ageWarning) {
            setError('만 14세 미만은 서비스를 이용할 수 없습니다.');
            return;
        }

        setLoading(true);

        try {
            const res = await fetch('/api/customers', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    customerName: form.name,
                    birthDate: form.birthDate,
                    phone: form.phone,
                    gender: form.gender || null,
                    birthTime: form.birthTime || null,
                    marketingAgree: form.marketingConsent,
                    sourceChannel: source,
                    campaignId: campaign || null,
                    storeId: store,
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                setError(data.error || '등록에 실패했습니다.');
                setLoading(false);
                return;
            }

            // 운세 생성 요청
            const fortuneRes = await fetch('/api/fortune', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ customerId: data.customer.id }),
            });

            const fortuneData = await fortuneRes.json();

            if (fortuneRes.ok) {
                router.push(`/fortune/${fortuneData.fortune.id}`);
            } else {
                setError('운세 생성에 실패했습니다. 다시 시도해주세요.');
            }
        } catch {
            setError('네트워크 오류가 발생했습니다.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="register-page">
            <div className="stars-bg" />
            <div className="container" style={{ position: 'relative', zIndex: 1 }}>
                <div className="register-header animate-fadeInUp">
                    <div style={{ fontSize: 48, marginBottom: 12 }}>✨</div>
                    <h1>운세를 확인하기 위해<br />간단한 정보를 입력해 주세요</h1>
                    <p>별자리 분석을 위한 최소한의 정보만 수집합니다</p>
                </div>

                <form onSubmit={handleSubmit}>
                    {/* 필수 정보 */}
                    <div className="register-section animate-fadeInUp" style={{ animationDelay: '0.1s' }}>
                        <div className="register-section-title">📋 필수 정보</div>

                        <div className="form-group">
                            <label className="form-label">
                                이름 또는 닉네임 <span className="required">*</span>
                            </label>
                            <input
                                type="text"
                                name="name"
                                className="form-input"
                                placeholder="예: 홍길동"
                                value={form.name}
                                onChange={handleChange}
                                required
                                id="input-name"
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">
                                생년월일 <span className="required">*</span>
                            </label>
                            <input
                                type="date"
                                name="birthDate"
                                className="form-input"
                                value={form.birthDate}
                                onChange={handleChange}
                                required
                                id="input-birthdate"
                            />
                            {ageWarning && (
                                <div className="age-warning">
                                    ⚠️ 만 14세 미만은 보호자 동의 없이 서비스를 이용할 수 없습니다.
                                </div>
                            )}
                        </div>

                        <div className="form-group">
                            <label className="form-label">
                                전화번호 <span className="required">*</span>
                            </label>
                            <input
                                type="tel"
                                name="phone"
                                className="form-input"
                                placeholder="010-0000-0000"
                                value={form.phone}
                                onChange={handleChange}
                                required
                                id="input-phone"
                            />
                            <div className="form-hint">쿠폰 발송에 사용됩니다</div>
                        </div>
                    </div>

                    {/* 선택 정보 */}
                    <div className="register-section animate-fadeInUp" style={{ animationDelay: '0.2s' }}>
                        <div className="register-section-title">🌟 선택 정보 (운세 정교화)</div>

                        <div className="form-group">
                            <label className="form-label">성별</label>
                            <select
                                name="gender"
                                className="form-select"
                                value={form.gender}
                                onChange={handleChange}
                                id="select-gender"
                            >
                                <option value="">선택하지 않음</option>
                                <option value="male">남성</option>
                                <option value="female">여성</option>
                                <option value="other">기타</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label className="form-label">태어난 시간</label>
                            <input
                                type="time"
                                name="birthTime"
                                className="form-input"
                                value={form.birthTime}
                                onChange={handleChange}
                                id="input-birthtime"
                            />
                            <div className="form-hint">더 정확한 운세를 위해 입력해 주세요</div>
                        </div>
                    </div>

                    {/* 동의 */}
                    <div className="consent-section animate-fadeInUp" style={{ animationDelay: '0.3s' }}>
                        <div className="register-section-title">📝 동의 사항</div>

                        <label className="checkbox-group consent-required" id="consent-service">
                            <input
                                type="checkbox"
                                name="serviceConsent"
                                checked={form.serviceConsent}
                                onChange={handleChange}
                            />
                            <div className="checkbox-label">
                                <strong>[필수] 개인정보 처리 동의</strong><br />
                                운세 결과 제공을 위해 개인정보 처리에 동의합니다.
                                <br />
                                <a href="/privacy" target="_blank" style={{ color: 'var(--accent-purple)', fontSize: 12 }}>
                                    개인정보처리방침 보기
                                </a>
                            </div>
                        </label>

                        <label className="checkbox-group consent-optional" id="consent-marketing">
                            <input
                                type="checkbox"
                                name="marketingConsent"
                                checked={form.marketingConsent}
                                onChange={handleChange}
                            />
                            <div className="checkbox-label">
                                <strong>[선택] 마케팅 수신 동의</strong><br />
                                이벤트·쿠폰·기념일 문자 수신에 동의합니다.
                                <br />
                                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                                    동의 시 생일 쿠폰 등 특별 혜택을 받으실 수 있습니다.
                                </span>
                            </div>
                        </label>
                    </div>

                    {error && (
                        <div className="form-error" style={{ marginBottom: 16, fontSize: 14, padding: 12, background: 'rgba(244,63,94,0.1)', borderRadius: 8 }}>
                            ⚠️ {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        className="btn btn-primary btn-lg btn-full"
                        disabled={loading || ageWarning}
                        id="submit-btn"
                    >
                        {loading ? (
                            <>
                                <span className="spinner" style={{ width: 20, height: 20, margin: 0, borderWidth: 2 }} />
                                운세 생성 중...
                            </>
                        ) : (
                            '🔮 운세 확인하기'
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
}

export default function RegisterPage() {
    return (
        <Suspense fallback={<div className="register-page"><div className="container"><div className="spinner" /></div></div>}>
            <RegisterForm />
        </Suspense>
    );
}
