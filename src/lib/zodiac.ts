// 별자리 데이터
const ZODIAC_SIGNS = [
    { name: '염소자리', nameEn: 'Capricorn', startMonth: 12, startDay: 22, endMonth: 1, endDay: 19, element: '土', trait: '책임감과 인내' },
    { name: '물병자리', nameEn: 'Aquarius', startMonth: 1, startDay: 20, endMonth: 2, endDay: 18, element: '水', trait: '혁신과 자유' },
    { name: '물고기자리', nameEn: 'Pisces', startMonth: 2, startDay: 19, endMonth: 3, endDay: 20, element: '水', trait: '직감과 공감' },
    { name: '양자리', nameEn: 'Aries', startMonth: 3, startDay: 21, endMonth: 4, endDay: 19, element: '火', trait: '열정과 도전' },
    { name: '황소자리', nameEn: 'Taurus', startMonth: 4, startDay: 20, endMonth: 5, endDay: 20, element: '土', trait: '안정과 풍요' },
    { name: '쌍둥이자리', nameEn: 'Gemini', startMonth: 5, startDay: 21, endMonth: 6, endDay: 21, element: '木', trait: '소통과 지혜' },
    { name: '게자리', nameEn: 'Cancer', startMonth: 6, startDay: 22, endMonth: 7, endDay: 22, element: '水', trait: '감성과 보호' },
    { name: '사자자리', nameEn: 'Leo', startMonth: 7, startDay: 23, endMonth: 8, endDay: 22, element: '火', trait: '리더십과 자신감' },
    { name: '처녀자리', nameEn: 'Virgo', startMonth: 8, startDay: 23, endMonth: 9, endDay: 22, element: '土', trait: '분석과 완벽' },
    { name: '천칭자리', nameEn: 'Libra', startMonth: 9, startDay: 23, endMonth: 10, endDay: 22, element: '金', trait: '균형과 조화' },
    { name: '전갈자리', nameEn: 'Scorpio', startMonth: 10, startDay: 23, endMonth: 11, endDay: 21, element: '水', trait: '통찰과 변화' },
    { name: '궁수자리', nameEn: 'Sagittarius', startMonth: 11, startDay: 22, endMonth: 12, endDay: 21, element: '火', trait: '모험과 낙관' },
];

export interface ZodiacInfo {
    name: string;
    nameEn: string;
    element: string;
    trait: string;
}

export function getZodiacSign(birthDate: string): ZodiacInfo {
    const [, monthStr, dayStr] = birthDate.split('-');
    const month = parseInt(monthStr, 10);
    const day = parseInt(dayStr, 10);

    for (const sign of ZODIAC_SIGNS) {
        if (sign.startMonth === 12) {
            // 염소자리: 12/22 ~ 1/19 (연도를 넘김)
            if ((month === 12 && day >= sign.startDay) || (month === 1 && day <= sign.endDay)) {
                return { name: sign.name, nameEn: sign.nameEn, element: sign.element, trait: sign.trait };
            }
        } else {
            if (
                (month === sign.startMonth && day >= sign.startDay) ||
                (month === sign.endMonth && day <= sign.endDay)
            ) {
                return { name: sign.name, nameEn: sign.nameEn, element: sign.element, trait: sign.trait };
            }
        }
    }

    // fallback
    return { name: '양자리', nameEn: 'Aries', element: '火', trait: '열정과 도전' };
}

export function isMinor(birthDate: string): boolean {
    const birth = new Date(birthDate);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
        age--;
    }
    return age < 14;
}
