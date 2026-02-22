'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface StoreInfo {
    storeSlug: string;
    storeName: string;
    logoEmoji: string;
    themeColor: string;
}

export default function StoreLandingClient({ store }: { store: StoreInfo }) {
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const handleStart = () => {
        setLoading(true);
        router.push(`/s/${store.storeSlug}/register`);
    };

    return (
        <div className="min-h-screen cosmic-bg flex flex-col items-center justify-center p-4">
            {/* 별 배경 */}
            <div className="stars" />
            <div className="stars2" />

            <div className="text-center max-w-lg mx-auto w-full px-4">
                {/* 매장 로고 이모지 */}
                <div
                    className="text-8xl mb-8 floating"
                    style={{ filter: `drop-shadow(0 0 20px ${store.themeColor})` }}
                >
                    {store.logoEmoji}
                </div>

                {/* 매장 브랜드 헤드라인 */}
                <h1 className="text-4xl sm:text-5xl font-bold mb-4 text-white leading-tight">
                    <span style={{ color: store.themeColor }}>{store.storeName}</span>이<br />
                    봐드리는
                </h1>
                <h2 className="text-5xl sm:text-6xl font-extrabold mb-8 glow-text">
                    오늘의 운세! 🔮
                </h2>

                <p className="text-gray-300 text-xl sm:text-2xl mb-12 leading-relaxed">
                    별자리와 오행으로 분석한<br />
                    <strong className="text-white">나만의 행운 메뉴</strong>를 확인하세요
                </p>

                {/* CTA 버튼 */}
                <button
                    onClick={handleStart}
                    disabled={loading}
                    className="btn-primary text-2xl font-bold px-12 py-6 rounded-2xl w-full max-w-sm mx-auto shadow-2xl"
                    style={{ '--theme-color': store.themeColor } as React.CSSProperties}
                >
                    {loading ? '로딩 중...' : '✨ 내 운세 확인하기'}
                </button>

                <p className="text-gray-500 text-base mt-8">
                    {store.storeName} × 오늘의 운세
                </p>
            </div>
        </div>
    );
}
