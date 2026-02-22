import Link from 'next/link';

export default function RootPage() {
  const features = [
    { icon: '🔮', title: '브랜드 운세 서비스', desc: '"우리 매장이 봐드리는 오늘의 운세!" 고객이 QR을 찍으면 매장 이름이 보입니다' },
    { icon: '📱', title: 'QR 코드 자동 생성', desc: '테이블마다 붙여두거나 영수증에 인쇄하세요. PNG/SVG 다운로드 지원' },
    { icon: '🎂', title: '생일 SMS 자동 발송', desc: '다이렉트센드 연동으로 생일·가입 30일·운세 리마인드 문자 자동 발송' },
    { icon: '📊', title: '고객 CRM 대시보드', desc: '마케팅 동의율, 운세 생성 수, 메시지 발송 현황을 한눈에' },
    { icon: '🔑', title: 'BYOK — 내 키 사용', desc: 'OpenAI & 다이렉트센드 키를 직접 입력. 플랫폼 비용 없음' },
    { icon: '🌟', title: 'AI 맞춤 운세', desc: 'GPT-4 기반, 별자리 + 오행 + 메뉴 매칭으로 개인화된 운세 생성' },
  ];

  return (
    <div className="min-h-screen cosmic-bg">
      <div className="stars" />
      <div className="stars2" />
      <div style={{ position: 'relative', zIndex: 1 }}>
        {/* 헤더 */}
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 40px' }}>
          <div style={{ fontSize: 24, fontWeight: 'bold', color: 'white' }}>🔮 운세 CRM</div>
          <div style={{ display: 'flex', gap: 12 }}>
            <a href="/admin/login" className="btn btn-secondary" style={{ fontSize: 14, padding: '8px 18px' }}>로그인</a>
            <a href="/onboard" className="btn btn-primary" style={{ fontSize: 14, padding: '8px 18px' }}>무료로 시작하기</a>
          </div>
        </header>

        {/* 히어로 */}
        <section style={{ textAlign: 'center', padding: '80px 20px 60px' }}>
          <div style={{ fontSize: 72, marginBottom: 24, lineHeight: 1 }}>🔮</div>
          <h1 style={{ fontSize: 48, fontWeight: 'extrabold', color: 'white', marginBottom: 16, lineHeight: 1.2 }}>
            <span style={{ color: 'var(--accent-purple)' }}>우리 매장</span>이 봐드리는<br />
            오늘의 운세!
          </h1>
          <p style={{ fontSize: 20, color: 'var(--text-muted)', marginBottom: 40, maxWidth: 540, margin: '0 auto 40px' }}>
            별자리·오행 AI 운세로 고객을 매장으로 끌어들이는<br />
            외식업 특화 CRM 서비스
          </p>
          <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
            <a href="/onboard" className="btn btn-primary" style={{ fontSize: 18, padding: '14px 36px', borderRadius: 16 }}>
              🚀 무료로 매장 등록하기
            </a>
            <a href="/s/demo" className="btn btn-secondary" style={{ fontSize: 18, padding: '14px 36px', borderRadius: 16 }}>
              🔮 데모 체험
            </a>
          </div>
        </section>

        {/* 흐름 설명 */}
        <section style={{ padding: '0 40px 60px', maxWidth: 900, margin: '0 auto' }}>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}>
            {[
              { step: '1', text: '매장 등록 (30초)' },
              { step: '→' },
              { step: '2', text: 'QR 코드 출력' },
              { step: '→' },
              { step: '3', text: '고객이 QR 스캔' },
              { step: '→' },
              { step: '4', text: '"똘래미갈비가 봐드리는 운세!" 표시' },
              { step: '→' },
              { step: '5', text: '고객 DB 자동 수집 + 생일 SMS' },
            ].map((item, i) => (
              item.step === '→'
                ? <span key={i} style={{ color: 'var(--accent-purple)', fontSize: 20 }}>→</span>
                : (
                  <div key={i} className="card" style={{ padding: '12px 16px', textAlign: 'center', fontSize: 13 }}>
                    <div style={{ fontWeight: 'bold', color: 'var(--accent-purple)', marginBottom: 4 }}>Step {item.step}</div>
                    <div style={{ color: 'white' }}>{item.text}</div>
                  </div>
                )
            ))}
          </div>
        </section>

        {/* 기능 */}
        <section style={{ padding: '0 40px 80px', maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
            {features.map(f => (
              <div key={f.title} className="card" style={{ padding: 24 }}>
                <div style={{ fontSize: 36, marginBottom: 12 }}>{f.icon}</div>
                <h3 style={{ fontSize: 16, fontWeight: 'bold', color: 'white', marginBottom: 8 }}>{f.title}</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: 14, lineHeight: 1.7 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section style={{ textAlign: 'center', padding: '0 20px 80px' }}>
          <div className="card" style={{ maxWidth: 480, margin: '0 auto', padding: 40 }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>🏪</div>
            <h2 style={{ fontSize: 24, fontWeight: 'bold', color: 'white', marginBottom: 8 }}>지금 바로 시작하세요</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: 24 }}>매장 이름 하나면 5분 안에 운세 서비스 완성</p>
            <a href="/onboard" className="btn btn-primary btn-lg" style={{ width: '100%', display: 'block', textAlign: 'center' }}>
              무료로 시작하기 →
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
