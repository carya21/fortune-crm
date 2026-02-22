'use client';

interface FortuneDisplayProps {
    fortune: {
        id: string;
        zodiacSign: string;
        todayEnergy: string;
        actionAdvice: string;
        luckyMenu: string;
        customer: {
            customerName: string;
            marketingAgree: boolean;
        };
        menu: {
            element: string;
        } | null;
    };
    today: string;
    storeName?: string;  // 매장명 (멀티테넌트 브랜딩)
    homeUrl?: string;    // 홈 버튼 URL (기본: /)
}

export default function FortuneDisplay({ fortune, today, storeName, homeUrl = '/' }: FortuneDisplayProps) {
    const elementEmoji: Record<string, string> = {
        '火': '🔥',
        '水': '💧',
        '木': '🌿',
        '金': '✨',
        '土': '🏔️',
    };

    const menuElement = fortune.menu?.element || '火';
    const emoji = elementEmoji[menuElement] || '✨';

    const handleShare = async () => {
        if (navigator.share) {
            try {
                await navigator.share({
                    title: '오늘의 운세',
                    text: `${fortune.customer.customerName}님의 오늘의 행운 메뉴는 ${fortune.luckyMenu}입니다!`,
                    url: window.location.href,
                });
            } catch {
                // user cancelled share
            }
        } else {
            // fallback: copy URL
            await navigator.clipboard.writeText(window.location.href);
            alert('링크가 복사되었습니다!');
        }
    };

    return (
        <div className="fortune-page">
            <div className="stars-bg" />
            <div className="container" style={{ position: 'relative', zIndex: 1 }}>
                {/* Header */}
                <div className="fortune-header animate-fadeInUp">
                    <div className="fortune-date">{today}</div>
                    <div className="fortune-zodiac-badge">
                        ⭐ {fortune.zodiacSign}
                    </div>
                    <h1 className="fortune-greeting">
                        {fortune.customer.customerName}님의<br />오늘의 운세
                    </h1>
                </div>

                {/* Card 1: 오늘의 기운 */}
                <div className="fortune-card">
                    <div className="fortune-card-icon" style={{ fontSize: '48px' }}>🌟</div>
                    <div className="fortune-card-title" style={{ fontSize: '20px' }}>오늘의 기운</div>
                    <div className="fortune-card-text" style={{ fontSize: '18px' }}>{fortune.todayEnergy}</div>
                </div>

                {/* Card 2: 추천 행동 */}
                <div className="fortune-card">
                    <div className="fortune-card-icon" style={{ fontSize: '48px' }}>💡</div>
                    <div className="fortune-card-title" style={{ fontSize: '20px' }}>오늘의 추천 행동</div>
                    <div className="fortune-card-text" style={{ fontSize: '18px' }}>{fortune.actionAdvice}</div>
                </div>

                {/* Card 3: 행운 메뉴 */}
                <div className="fortune-card fortune-menu-card">
                    <div className="fortune-card-icon" style={{ fontSize: '48px' }}>{emoji}</div>
                    <div className="fortune-card-title" style={{ fontSize: '20px' }}>오늘의 행운 메뉴</div>
                    <div className="fortune-menu-name" style={{ fontSize: '36px' }}>{fortune.luckyMenu}</div>
                    <div className="fortune-card-text" style={{ fontSize: '18px' }}>
                        {fortune.zodiacSign}의 기운과 {menuElement}의 에너지가 만나<br />
                        오늘 {fortune.customer.customerName}님에게 최고의 기운을 선사합니다!
                    </div>

                    {fortune.customer.marketingAgree && (
                        <div className="fortune-coupon">
                            <div className="fortune-coupon-title" style={{ fontSize: '16px' }}>🎉 특별 할인 쿠폰</div>
                            <div className="fortune-coupon-desc" style={{ fontSize: '14px' }}>
                                {fortune.luckyMenu} 10% 할인 • 오늘 하루 유효
                            </div>
                        </div>
                    )}
                </div>

                {/* Actions */}
                <div className="fortune-actions">
                    <a href={homeUrl} className="btn btn-secondary" style={{ flex: 1, textAlign: 'center' }}>
                        🏠 처음으로
                    </a>
                    <button
                        className="btn btn-primary"
                        style={{ flex: 1 }}
                        onClick={handleShare}
                        id="share-btn"
                    >
                        📤 공유하기
                    </button>
                </div>

                {/* Footer info */}
                <div style={{ textAlign: 'center', marginTop: 40, color: 'var(--text-muted)', fontSize: 12 }}>
                    <p>본 운세는 재미를 위한 것이며 과학적 근거가 없습니다.</p>
                    <p style={{ marginTop: 4 }}>© {storeName || 'Mr. 곽 식당'}</p>
                </div>
            </div>
        </div>
    );
}
