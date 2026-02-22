# 운세 CRM 배포 가이드

## 아키텍처

```
고객 브라우저 (PWA)
    ↓
Vercel (Next.js App)    ← 모든 API, 고객 페이지, 관리자 대시보드
    ↓
Neon PostgreSQL          ← 운영 DB
    ↑
Railway Cron             ← 매일 09:00 KST 배치 실행 (생일/가입30일/리마인드 + SMS 발송)
    ↓
다이렉트센드 SMS API     ← 실제 문자 발송
```

---

## 1단계: Neon PostgreSQL 설정

1. [neon.tech](https://neon.tech) → 새 프로젝트 생성
2. **ap-southeast-1** (서울 근접) 또는 **us-east-1** 선택
3. Dashboard → Connection Details에서 두 URL 복사:
   - **Connection string**: `DATABASE_URL`에 사용 (Pooled)
   - **Direct connection**: `DIRECT_URL`에 사용 (마이그레이션용)

---

## 2단계: 다이렉트센드 설정

1. [directsend.co.kr](https://directsend.co.kr) 계정 로그인
2. **마이페이지 → 회원정보 → 사용자 설정 → API Key 발급/관리**
3. 서버 IP 등록 (Vercel은 고정 IP 없음 → **0.0.0.0/0 허용** 또는 Vercel IP 범위 등록)
4. **마이페이지 → 발신번호 관리** → 발신 번호 사전 등록 및 인증
5. 080 무료 수신거부 번호 신청 (광고성 문자 필수)

---

## 3단계: Vercel 배포

### GitHub 연결
```bash
cd "/Users/yonu/Mr_kwak /fortune-crm"
git init
git add .
git commit -m "Initial commit: Fortune CRM"
# GitHub에서 repository 생성 후:
git remote add origin https://github.com/YOUR_ID/fortune-crm.git
git push -u origin main
```

### Vercel 환경변수 설정
Vercel Dashboard → Project → Settings → Environment Variables:

| 변수명 | 값 |
|--------|-----|
| `DATABASE_URL` | Neon Pooled Connection String |
| `DIRECT_URL` | Neon Direct Connection String |
| `OPENAI_API_KEY` | sk-... |
| `DIRECTSEND_USER_ID` | 다이렉트센드 ID |
| `DIRECTSEND_API_KEY` | API Key |
| `DIRECTSEND_SENDER` | 등록된 발신번호 (01012345678) |
| `DIRECTSEND_OPT_OUT` | 080 무료거부 번호 |
| `CRON_SECRET` | 임의의 긴 랜덤 문자열 |

### Vercel 프로젝트 Import
1. [vercel.com](https://vercel.com) → New Project → GitHub Import
2. **Root Directory**: `Mr_kwak /fortune-crm` (공백 포함 경로 주의)
3. **Build Command**: `npm run vercel-build` (또는 자동 감지)
4. Deploy!

> ⚠️ **첫 배포 후** DB 마이그레이션이 자동 실행됩니다 (`prisma migrate deploy`).

---

## 4단계: Railway 스케줄러

### Railway 프로젝트 생성
1. [railway.app](https://railway.app) → New Project → Deploy from GitHub
2. 동일 레포지토리 선택
3. **Settings → Start Command**: `npm run scheduler`

### Railway 환경변수
Vercel과 동일한 환경변수 설정 (DATABASE_URL, DIRECTSEND_*, CRON_SECRET)

### Railway Cron 설정
1. Railway Dashboard → Project → **Cron Jobs** 탭
2. New Cron Job:
   - **Command**: `npm run scheduler`
   - **Schedule**: `0 0 * * *` (UTC 00:00 = KST 09:00)

---

## 5단계: PWA 아이콘 생성

```bash
# 192x192, 512x512 아이콘을 public/icons/ 에 저장
mkdir -p public/icons
# 디자인 도구로 생성하거나 이미지를 복사
```

---

## 운영 체계

### SMS 발송 흐름
```
매일 09:00 KST
    Railway Cron
    → scripts/daily-scheduler.ts 실행
      1. 오늘 생일자 MessageJob 생성
      2. 가입 30일 고객 MessageJob 생성
      3. 15일 미접속 리마인드 MessageJob 생성
      4. 대기 중 MessageJob → 다이렉트센드 API 발송
```

### 수신거부 처리
- URL: `POST /api/sms/optout`
- Body: `{ phone: "01012345678" }`
- 080 무료거부 연동: 다이렉트센드에서 제공하는 Callback webhook으로 연결

### 광고성 문자 법적 요건 (자동 처리됨)
- `(광고)` 표시 ✅
- 업체명 기재 ✅  
- 080 무료 수신거부 번호 ✅

---

## 로컬 개발 (SQLite)

```bash
# .env 파일
DATABASE_URL="file:./dev.db"

npm run dev
# http://localhost:3000
# http://localhost:3000/admin
```

## 운영 DB 연결 로컬 테스트

```bash
# .env.local 파일에 Neon URL 설정
DATABASE_URL="postgresql://..."
DIRECT_URL="postgresql://..."

npx prisma db push      # 스키마 동기화 (개발용)
npx prisma db seed      # 시드 데이터 삽입
npm run scheduler       # 스케줄러 수동 실행
```
