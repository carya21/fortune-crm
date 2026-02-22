'use client';

import { useState, useEffect, useCallback } from 'react';

interface PageProps { params: Promise<{ storeSlug: string }> }

export default function QRCodePage({ params }: PageProps) {
    const [storeSlug, setStoreSlug] = useState('');
    const [qrDataUrl, setQrDataUrl] = useState('');
    const [loading, setLoading] = useState(true);
    const [url, setUrl] = useState('');

    const loadQR = useCallback(async (slug: string) => {
        setLoading(true);
        try {
            const res = await fetch(`/api/stores/${slug}/qrcode?format=dataurl`);
            const data = await res.json();
            setQrDataUrl(data.dataUrl);
            setUrl(data.url);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        params.then(p => {
            setStoreSlug(p.storeSlug);
            loadQR(p.storeSlug);
        });
    }, [params, loadQR]);

    const handleDownloadPng = () => {
        window.open(`/api/stores/${storeSlug}/qrcode?format=png`, '_blank');
    };

    const handleDownloadSvg = () => {
        window.open(`/api/stores/${storeSlug}/qrcode?format=svg`, '_blank');
    };

    const handleCopyUrl = async () => {
        await navigator.clipboard.writeText(url);
        alert('URL이 복사되었습니다!');
    };

    return (
        <div>
            <h1 style={{ fontSize: 28, fontWeight: 'bold', color: 'white', marginBottom: 8 }}>📱 QR 코드</h1>
            <p style={{ color: 'var(--text-muted)', marginBottom: 32 }}>
                고객에게 나눠줄 QR 코드를 다운로드하세요. 테이블마다 붙여두거나 영수증에 인쇄하세요.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 32, alignItems: 'start' }}>
                {/* QR 미리보기 */}
                <div className="card" style={{ padding: 24, textAlign: 'center' }}>
                    {loading ? (
                        <div style={{ height: 250, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <div className="spinner" />
                        </div>
                    ) : qrDataUrl ? (
                        <img src={qrDataUrl} alt="QR Code" style={{ width: '100%', borderRadius: 8 }} />
                    ) : (
                        <div style={{ height: 250, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                            QR 로드 실패
                        </div>
                    )}
                </div>

                {/* 안내 및 다운로드 */}
                <div>
                    <div className="card" style={{ padding: 24, marginBottom: 16 }}>
                        <h2 style={{ fontSize: 16, fontWeight: 'bold', color: 'white', marginBottom: 12 }}>🔗 고객 접속 URL</h2>
                        <div style={{
                            padding: '12px 16px', background: 'var(--bg-primary)', borderRadius: 8,
                            fontFamily: 'monospace', fontSize: 13, color: 'var(--accent-purple)',
                            wordBreak: 'break-all', marginBottom: 12,
                        }}>
                            {url || '로딩 중...'}
                        </div>
                        <button onClick={handleCopyUrl} className="btn btn-secondary" style={{ fontSize: 13, padding: '8px 16px' }}>
                            📋 URL 복사
                        </button>
                    </div>

                    <div className="card" style={{ padding: 24, marginBottom: 16 }}>
                        <h2 style={{ fontSize: 16, fontWeight: 'bold', color: 'white', marginBottom: 16 }}>⬇️ 다운로드</h2>
                        <div style={{ display: 'flex', gap: 12 }}>
                            <button onClick={handleDownloadPng} className="btn btn-primary" style={{ flex: 1, fontSize: 14, padding: '10px 16px' }}>
                                📸 PNG 다운로드
                            </button>
                            <button onClick={handleDownloadSvg} className="btn btn-secondary" style={{ flex: 1, fontSize: 14, padding: '10px 16px' }}>
                                🎨 SVG 다운로드
                            </button>
                        </div>
                    </div>

                    <div className="card" style={{ padding: 24 }}>
                        <h2 style={{ fontSize: 16, fontWeight: 'bold', color: 'white', marginBottom: 12 }}>💡 활용 방법</h2>
                        <ul style={{ color: 'var(--text-muted)', fontSize: 14, lineHeight: 2, paddingLeft: 16 }}>
                            <li>테이블마다 아크릴 스탠드에 삽입</li>
                            <li>영수증 하단에 QR 코드 인쇄</li>
                            <li>출입문/메뉴판에 부착</li>
                            <li>인스타그램/카카오 채널에 공유</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
}
