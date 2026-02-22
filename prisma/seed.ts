import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Create a default test store to satisfy relations
  const store = await prisma.store.upsert({
    where: { storeSlug: 'test_store_001' },
    update: {},
    create: {
      id: 'store_001',
      storeSlug: 'test_store_001',
      storeName: '테스트 브랜치',
      ownerEmail: 'test@example.com',
      passwordHash: 'dummy',
    },
  });

  const menus = [
    { name: '매운닭발', tags: '["火", "스트레스해소", "매운맛"]', element: '火', price: 18000, storeId: store.id },
    { name: '육회', tags: '["金", "재물운", "신선"]', element: '金', price: 25000, storeId: store.id },
    { name: '삼겹살', tags: '["土", "안정", "든든함"]', element: '土', price: 16000, storeId: store.id },
    { name: '해물파전', tags: '["水", "소통운", "바다"]', element: '水', price: 15000, storeId: store.id },
    { name: '닭갈비', tags: '["火", "열정", "매콤달콤"]', element: '火', price: 14000, storeId: store.id },
    { name: '비빔냉면', tags: '["水", "새로운시작", "시원"]', element: '水', price: 10000, storeId: store.id },
  ];

  for (const menu of menus) {
    const existing = await prisma.menu.findFirst({ where: { storeId: store.id, name: menu.name } });
    if (existing) {
      await prisma.menu.update({ where: { id: existing.id }, data: menu });
    } else {
      await prisma.menu.create({ data: menu });
    }
  }

  console.log(`✅ ${menus.length}개 메뉴 시드 완료`);

  // 테스트용 고객 데이터
  const testCustomer = await prisma.customer.upsert({
    where: { storeId_phoneNumberE164: { storeId: store.id, phoneNumberE164: '+821012345678' } },
    update: {},
    create: {
      customerName: '김테스트',
      phoneNumberE164: '+821012345678',
      birthDate: '1990-05-15',
      gender: 'male',
      marketingAgree: true,
      marketingAgreeAt: new Date(),
      sourceChannel: 'qr_table',
      storeId: store.id,
    },
  });

  const additionalCustomers = [
    { name: '이하나', phone: '+821023456789', birth: '1988-02-22', gender: 'female', marketing: true },
    { name: '박민수', phone: '+821034567890', birth: '1995-07-10', gender: 'male', marketing: true },
  ];

  for (const c of additionalCustomers) {
    await prisma.customer.upsert({
      where: { storeId_phoneNumberE164: { storeId: store.id, phoneNumberE164: c.phone } },
      update: {},
      create: {
        customerName: c.name,
        phoneNumberE164: c.phone,
        birthDate: c.birth,
        gender: c.gender,
        marketingAgree: c.marketing,
        marketingAgreeAt: c.marketing ? new Date() : null,
        sourceChannel: 'qr_table',
        storeId: store.id,
      },
    });
  }

  await prisma.consentLog.create({
    data: {
      storeId: store.id,
      customerId: testCustomer.id,
      consentType: 'service',
      consentValue: true,
      consentText: '운세 결과 제공을 위해 개인정보 처리에 동의합니다.',
      consentVersion: '1.0',
    },
  });

  await prisma.consentLog.create({
    data: {
      storeId: store.id,
      customerId: testCustomer.id,
      consentType: 'marketing',
      consentValue: true,
      consentText: '이벤트·쿠폰·기념일 문자 수신에 동의합니다.',
      consentVersion: '1.0',
    },
  });

  console.log('✅ 테스트 고객 데이터 시드 완료');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
