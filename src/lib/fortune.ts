import OpenAI from 'openai';

interface FortuneInput {
    customerName: string;
    birthDate: string;
    zodiacSign: string;
    zodiacElement: string;
    zodiacTrait: string;
    menuList: { name: string; tags: string | string[]; element: string }[];
}

interface FortuneResult {
    todayEnergy: string;
    actionAdvice: string;
    luckyMenu: string;
    luckyMenuName: string;
}

const DEMO_FORTUNES: FortuneResult[] = [
    {
        todayEnergy: '오늘은 따뜻한 에너지가 충만한 날입니다. 주변 사람들과의 소통에서 행운이 찾아올 거예요.',
        actionAdvice: '오늘은 새로운 사람에게 먼저 인사를 건네보세요. 뜻밖의 좋은 인연이 될 수 있습니다.',
        luckyMenu: '',
        luckyMenuName: '삼겹살',
    },
    {
        todayEnergy: '창의적인 기운이 가득한 하루입니다. 평소 미뤄왔던 아이디어를 실행에 옮기기 좋은 날이에요.',
        actionAdvice: '점심시간에 5분만 산책해 보세요. 머리가 맑아지면서 좋은 영감이 떠오를 거예요.',
        luckyMenu: '',
        luckyMenuName: '육회',
    },
    {
        todayEnergy: '안정적이고 편안한 기운이 감도는 날입니다. 가까운 사람들과 함께하면 에너지가 충전됩니다.',
        actionAdvice: '오늘은 무리하지 말고 한 가지 일에 집중해 보세요. 완성의 기쁨을 느낄 수 있을 거예요.',
        luckyMenu: '',
        luckyMenuName: '된장찌개',
    },
];

export async function generateFortune(input: FortuneInput, openaiKey?: string | null): Promise<FortuneResult> {
    const apiKey = openaiKey || process.env.OPENAI_API_KEY;

    if (!apiKey) {
        // 데모 모드: 고정 운세 반환
        const demo = DEMO_FORTUNES[Math.floor(Math.random() * DEMO_FORTUNES.length)];
        // 랜덤 메뉴 매칭
        const matchedMenu = input.menuList.find(m => m.name === demo.luckyMenuName) || input.menuList[0];
        return {
            ...demo,
            luckyMenu: matchedMenu?.name || '삼겹살',
            luckyMenuName: matchedMenu?.name || '삼겹살',
        };
    }

    const openai = new OpenAI({ apiKey });

    const menuListText = input.menuList
        .map(m => {
            const tagsStr = Array.isArray(m.tags) ? m.tags.join(', ') : m.tags;
            return `${m.name} (${m.element}, ${tagsStr})`;
        })
        .join('\n');

    const today = new Date().toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        weekday: 'long',
    });

    const prompt = `당신은 한국의 유명한 점성술사 겸 운세 전문가입니다. 고객의 탄생 정보(태양궁, 별자리 원소 등)를 바탕으로, 단순한 띠별/별자리 운세를 넘어선 'Birth Chart(출생 천궁도)' 기반의 깊이 있고 전문적인 오늘의 운세를 생성해 주세요.

고객 이름: ${input.customerName}
생년월일: ${input.birthDate}
별자리: ${input.zodiacSign}
별자리 특성: ${input.zodiacTrait}
별자리 원소: ${input.zodiacElement}
오늘 날짜: ${today}
매장 메뉴 목록:
${menuListText}

다음 JSON 형식으로 정확히 응답해 주세요:
{
  "todayEnergy": "오늘의 행성 배치와 고객의 ${input.zodiacSign} 태양궁 에너지가 어떻게 상호작용하는지 분석한 기운 요약 (3~4문장, 전문적이고 신비로운 점성술 톤)",
  "actionAdvice": "점성술적 관점에서 오늘 피해야 할 것과 집중해야 할 구체적인 추천 행동 (2~3문장)",
  "luckyMenuName": "매장 메뉴 목록 중 정확히 하나를 선택 (별자리 원소와 메뉴 태그의 오행을 고려하여 매칭)"
}

중요 규칙:
1. luckyMenuName은 반드시 매장 메뉴 목록에 있는 메뉴명 중 하나여야 합니다.
2. 별자리의 오행 원소와 메뉴의 오행 태그를 자연스럽게 연결하세요.
3. 톤은 단순한 운세가 아닌, 행성의 움직임과 기운을 읽어내는 전문적이고 깊이 있는 점성술사의 톤을 유지하세요.
4. JSON만 출력하세요.`;

    try {
        const completion = await openai.chat.completions.create({
            model: 'gpt-4o',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.8,
            max_tokens: 600,
            response_format: { type: 'json_object' },
        });

        const content = completion.choices[0]?.message?.content;
        if (!content) throw new Error('No response from AI');

        const parsed = JSON.parse(content);

        return {
            todayEnergy: parsed.todayEnergy || '오늘은 좋은 기운이 가득한 날입니다.',
            actionAdvice: parsed.actionAdvice || '새로운 것에 도전해 보세요.',
            luckyMenu: parsed.luckyMenuName || input.menuList[0]?.name || '삼겹살',
            luckyMenuName: parsed.luckyMenuName || input.menuList[0]?.name || '삼겹살',
        };
    } catch (error) {
        console.error('AI fortune generation failed:', error);
        // fallback
        const randomMenu = input.menuList[Math.floor(Math.random() * input.menuList.length)];
        return {
            todayEnergy: `${input.customerName}님, 오늘은 ${input.zodiacSign}의 기운이 빛나는 날입니다. 좋은 일이 가득할 거예요!`,
            actionAdvice: '가까운 사람에게 따뜻한 말 한마디를 건네보세요. 좋은 에너지가 돌아올 거예요.',
            luckyMenu: randomMenu?.name || '삼겹살',
            luckyMenuName: randomMenu?.name || '삼겹살',
        };
    }
}
