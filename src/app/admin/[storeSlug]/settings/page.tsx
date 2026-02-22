'use client';

import { useState, useEffect, useCallback } from 'react';

interface PageProps { params: Promise<{ storeSlug: string }> }

export default function StoreSettingsPage({ params }: PageProps) {
    const [storeSlug, setStoreSlug] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
    const [settings, setSettings] = useState({
        storeName: '', themeColor: '#8b5cf6', logoEmoji: '🔮',
        openaiKey: '', dsUserId: '', dsApiKey: '', dsSender: '', dsOptOut: '',
        hasOpenaiKey: false, hasDsUserId: false, hasDsApiKey: false,
    });

    const loadSettings = useCallback(async (slug: string) => {
        const res = await fetch(`/api/stores/${slug}`);
        const data = await res.json();
        setSettings(prev => ({ ...prev, ...data, openaiKey: '', dsUserId: '', dsApiKey: '' }));
        setLoading(false);
    }, []);

    useEffect(() => {
        params.then(p => { setStoreSlug(p.storeSlug); loadSettings(p.storeSlug); });
    }, [params, loadSettings]);

    const handleSave = async () => {
        setSaving(true); setMsg(null);
        try {
            const body: Record<string, string> = {
                storeName: settings.storeName, themeColor: settings.themeColor, logoEmoji: settings.logoEmoji,
                dsSender: settings.dsSender, dsOptOut: settings.dsOptOut,
            };
            if (settings.openaiKey) body.openaiKey = settings.openaiKey;
            if (settings.dsUserId) body.dsUserId = settings.dsUserId;
            if (settings.dsApiKey) body.dsApiKey = settings.dsApiKey;

            const res = await fetch(`/api/stores/${storeSlug}`, {
                method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
            });
            const data = await res.json();
            if (res.ok) { setMsg({ type: 'ok', text: '✅ 설정이 저장되었습니다.' }); setSettings(prev => ({ ...prev, openaiKey: '', dsUserId: '', dsApiKey: '' })); loadSettings(storeSlug); }
            else setMsg({ type: 'err', text: data.error || '저장 실패' });
        } finally { setSaving(false); }
    };

    if (loading) return <div style={{ color: 'white' }}>로딩 중...</div>;

    const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
        <div className="card" style={{ padding: 24, marginBottom: 20 }}>
            <h2 style={{ fontSize: 15, fontWeight: 'bold', color: 'white', marginBottom: 16 }}>{title}</h2>
            {children}
        </div>
    );

    const Input = ({ label, value, onChange, type = 'text', placeholder, hint }: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; hint?: string }) => (
        <div className="form-group">
            <label className="form-label">{label}</label>
            <input type={type} className="form-input" value={value} placeholder={placeholder}
                onChange={e => onChange(e.target.value)} />
            {hint && <div className="form-hint">{hint}</div>}
        </div>
    );

    return (
        <div>
            <h1 style={{ fontSize: 28, fontWeight: 'bold', color: 'white', marginBottom: 8 }}>⚙️ 매장 설정</h1>
            <p style={{ color: 'var(--text-muted)', marginBottom: 32 }}>API 키와 매장 정보를 설정하세요</p>

            <div style={{ maxWidth: 600 }}>
                <Section title="🏪 매장 정보">
                    <Input label="매장 이름" value={settings.storeName} onChange={v => setSettings(p => ({ ...p, storeName: v }))} placeholder="똘래미 갈비" />
                    <Input label="로고 이모지" value={settings.logoEmoji} onChange={v => setSettings(p => ({ ...p, logoEmoji: v }))} placeholder="🔮" hint="한 글자 이모지를 입력하세요" />
                    <div className="form-group">
                        <label className="form-label">테마 색상</label>
                        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                            <input type="color" value={settings.themeColor} onChange={e => setSettings(p => ({ ...p, themeColor: e.target.value }))}
                                style={{ width: 48, height: 40, borderRadius: 8, border: '1px solid var(--border-color)', cursor: 'pointer', background: 'none' }} />
                            <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>{settings.themeColor}</span>
                        </div>
                    </div>
                </Section>

                <Section title="🤖 OpenAI API Key">
                    <Input label={settings.hasOpenaiKey ? '새 API Key로 교체 (현재 설정됨 ✅)' : 'API Key'}
                        value={settings.openaiKey} onChange={v => setSettings(p => ({ ...p, openaiKey: v }))}
                        type="password" placeholder={settings.hasOpenaiKey ? '변경 시에만 입력' : 'sk-...'}
                        hint="https://platform.openai.com/api-keys 에서 발급" />
                </Section>

                <Section title="📱 다이렉트센드 SMS 설정">
                    <Input label={settings.hasDsUserId ? '계정 ID (현재 설정됨 ✅)' : '계정 ID (User ID)'}
                        value={settings.dsUserId} onChange={v => setSettings(p => ({ ...p, dsUserId: v }))}
                        placeholder={settings.hasDsUserId ? '변경 시에만 입력' : '다이렉트센드 로그인 아이디'} />
                    <Input label={settings.hasDsApiKey ? 'API Key (현재 설정됨 ✅)' : 'API Key'}
                        value={settings.dsApiKey} onChange={v => setSettings(p => ({ ...p, dsApiKey: v }))}
                        type="password" placeholder={settings.hasDsApiKey ? '변경 시에만 입력' : '마이페이지 > API Key 발급'} />
                    <Input label="발신번호" value={settings.dsSender} onChange={v => setSettings(p => ({ ...p, dsSender: v }))}
                        placeholder="01012345678" hint="사전 등록된 발신번호" />
                    <Input label="080 무료거부 번호" value={settings.dsOptOut} onChange={v => setSettings(p => ({ ...p, dsOptOut: v }))}
                        placeholder="0800000000" hint="광고성 문자 필수 기재" />
                </Section>

                {msg && (
                    <div style={{
                        padding: '10px 16px', borderRadius: 8, marginBottom: 16,
                        background: msg.type === 'ok' ? 'rgba(52,211,153,0.1)' : 'rgba(244,63,94,0.1)',
                        color: msg.type === 'ok' ? '#34d399' : '#f43f5e', fontSize: 14
                    }}>
                        {msg.text}
                    </div>
                )}

                <button onClick={handleSave} className="btn btn-primary btn-lg" disabled={saving} style={{ width: '100%' }}>
                    {saving ? '저장 중...' : '💾 설정 저장'}
                </button>
            </div>
        </div>
    );
}
