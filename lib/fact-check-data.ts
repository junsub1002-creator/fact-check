import { EXTRA_QUIZZES } from '@/lib/quiz-bank'

export type Category = 'GREEN' | 'YELLOW' | 'RED'

export type FactCheckResult = {
  id: string
  title: string
  text: string
  category: Category
  summary: string
  desc: string
  tips: string[]
  sources: { name: string; url: string }[]
  link?: { url: string; hostname: string; title: string }
}

export type ExtractedPage = {
  url: string
  hostname: string
  title: string
  description: string
  text: string
}

const URL_PATTERN = /https?:\/\/[^\s<>"']+/i

export function findUrl(input: string) {
  return input.match(URL_PATTERN)?.[0] ?? null
}

const TRUSTED_DOMAIN_RULES: { pattern: RegExp; label: string }[] = [
  { pattern: /\.go\.kr$/, label: '정부 기관(.go.kr)' },
  { pattern: /\.re\.kr$/, label: '공공 연구 기관(.re.kr)' },
  { pattern: /\.ac\.kr$/, label: '대학 및 교육 기관(.ac.kr)' },
  { pattern: /\.gov$/, label: '해외 정부 기관(.gov)' },
  { pattern: /\.edu$/, label: '해외 교육 기관(.edu)' },
  { pattern: /(^|\.)kosis\.kr$/, label: 'KOSIS 국가통계포털' },
  { pattern: /(^|\.)korea\.kr$/, label: '대한민국 정책브리핑' },
]

const OPEN_PLATFORM_RULES: { pattern: RegExp; label: string }[] = [
  { pattern: /(^|\.)blog\.naver\.com$|(^|\.)tistory\.com$|(^|\.)brunch\.co\.kr$|(^|\.)velog\.io$/, label: '개인 블로그' },
  { pattern: /(^|\.)cafe\.naver\.com$|(^|\.)cafe\.daum\.net$|(^|\.)dcinside\.com$|(^|\.)fmkorea\.com$|(^|\.)theqoo\.net$/, label: '온라인 커뮤니티·카페' },
  { pattern: /(^|\.)namu\.wiki$|(^|\.)wikipedia\.org$/, label: '오픈형 위키 백과' },
  { pattern: /(^|\.)youtube\.com$|(^|\.)youtu\.be$|(^|\.)instagram\.com$|(^|\.)facebook\.com$|(^|\.)x\.com$|(^|\.)twitter\.com$|(^|\.)tiktok\.com$|(^|\.)threads\.net$/, label: 'SNS·동영상 플랫폼' },
]

export function analyzeLink(page: ExtractedPage): FactCheckResult {
  const hostname = page.hostname.replace(/^www\./, '')
  const link = { url: page.url, hostname, title: page.title }
  const displayText = page.title || page.description || page.url

  const trusted = TRUSTED_DOMAIN_RULES.find((rule) => rule.pattern.test(hostname))
  if (trusted) {
    return {
      id: 'link-trusted',
      title: '🔗 링크 출처 분석',
      text: displayText,
      category: 'GREEN',
      summary: `${trusted.label} 공식 도메인에서 게시된 신뢰도 높은 자료입니다.`,
      desc: `이 링크(${hostname})는 법적·제도적으로 관리되는 공공 도메인에 속합니다. 공식 기관이 직접 발행한 자료이므로 보고서나 기획서에 출처와 함께 인용하기에 적합합니다.`,
      tips: [
        '게시 날짜를 확인하여 최신 정책·통계인지 점검하세요.',
        '인용할 때는 기관명, 문서 제목, 게시일, 링크 주소를 함께 표기하세요.',
      ],
      sources: [
        { name: '대한민국 정책브리핑 뉴스', url: 'https://www.korea.kr' },
        { name: 'KOSIS 국가통계포털', url: 'https://kosis.kr' },
      ],
      link,
    }
  }

  const contentResult = analyzeText(page.text)
  const platform = OPEN_PLATFORM_RULES.find((rule) => rule.pattern.test(hostname))

  if (platform && contentResult.category === 'GREEN') {
    return {
      ...contentResult,
      id: 'link-platform',
      title: '🔗 링크 출처 분석',
      text: displayText,
      category: 'YELLOW',
      summary: `글의 어조는 신뢰할 만하지만, 누구나 작성할 수 있는 ${platform.label}에 게시된 자료입니다.`,
      desc: `이 링크(${hostname})는 ${platform.label}입니다. 공식 통계나 기관을 인용하는 표현이 있더라도 작성자가 원문을 정확히 옮겼는지 보장되지 않으므로, 글에 언급된 원 출처를 직접 찾아 대조해야 합니다.`,
      tips: [
        '글에서 인용한 기관·보고서의 원문 링크를 찾아 직접 확인하세요.',
        '작성자의 전문성, 작성 목적(광고·협찬 여부)을 함께 살펴보세요.',
      ],
      link,
    }
  }

  const platformNote = platform
    ? ` 또한 이 링크는 누구나 작성할 수 있는 ${platform.label}(${hostname})에 게시되어 있어 출처 검증이 더욱 필요합니다.`
    : ` 게시 출처: ${hostname}`

  return {
    ...contentResult,
    id: `link-${contentResult.category.toLowerCase()}`,
    title: '🔗 링크 출처 분석',
    text: displayText,
    desc: contentResult.desc + platformNote,
    link,
  }
}

export type Quiz = {
  question: string
  options: { text: string; isCorrect: boolean }[]
  comment: string
}

export type RankInfo = {
  id: string
  title: string
  scoreRange: string
  desc: string
  bgColor: string
  highlightColor: string
  badgeColor: string
  checkFn: (score: number) => boolean
  blueText: string
}

export const SAMPLE_CASES: FactCheckResult[] = [
  {
    id: 'case-1',
    title: '💻 세종대왕 맥북 던짐 사건',
    text: '조선왕조실록에 따르면 세종대왕이 훈민정음 작성 도중 오타가 나자 화가 나 맥북프로를 던졌다고 합니다.',
    category: 'RED',
    summary: '완전한 역사 왜곡이자 대표적인 AI 환각(Hallucination) 정보입니다.',
    desc: '조선시대에는 현대 노트북 기술이 존재하지 않았습니다. 이는 인터넷 유머나 생성형 AI가 거짓 배경 정보를 마치 사실인 것처럼 매끄럽게 꾸며낸 대표적인 허위 정보(환각 현상)입니다.',
    tips: [
      '역사적 주장은 국사편찬위원회나 한국학중앙연구원 등 공인된 학술 데이터베이스에서 대조하세요.',
      '정보가 담고 있는 시간적 배경과 과학적 기술의 인과 관계가 상식에 맞는지 점검하십시오.',
    ],
    sources: [
      { name: '국사편찬위원회 우리역사넷', url: 'http://contents.history.go.kr' },
      { name: '조선왕조실록 공식 아카이브', url: 'http://sillok.history.go.kr' },
    ],
  },
  {
    id: 'case-2',
    title: '🏝️ 독도의 행정 구역과 정보',
    text: '독도는 대한민국의 영토이며, 행정구역상 경상북도 울릉군 울릉읍 독도리에 속합니다.',
    category: 'GREEN',
    summary: '정부 공인 및 공식 사료를 기반으로 검증된 신뢰 정보입니다.',
    desc: '대한민국 외교부, 정부 유관 기관, 국토지리정보 및 공인 백과사전 등에서 완벽하게 상호 교차 검증을 마친 표준 사실 정보입니다. 공적 서류나 전문 기획서 작성 시 출처와 함께 바로 인용하셔도 좋습니다.',
    tips: [
      '정부 공식 도메인(.go.kr)이나 대학 및 공공 연구 기관(.ac.kr, .re.kr)의 지표는 신뢰도가 최고 수준입니다.',
      '백과사전에 등록된 학술적 정의를 최우선으로 수렴하면 자료의 논리성이 한층 강화됩니다.',
    ],
    sources: [
      { name: '대한민국 외교부 독도 센터', url: 'https://dokdo.mofa.go.kr' },
      { name: '네이버 지식백과 (두산백과)', url: 'https://terms.naver.com' },
    ],
  },
  {
    id: 'case-3',
    title: '🍌 특정 과일 섭취와 체취 소문',
    text: '바나나를 매일 3개 이상 꾸준히 먹으면 몸에서 달콤한 바나나 향기가 저절로 우러난다는 소문이 있어요.',
    category: 'YELLOW',
    summary: '과학적 인과관계나 객관적 증거가 부족한 미검증 정보입니다.',
    desc: '개인 SNS, 소셜 커뮤니티, 카페 등에서 흥미 유발을 목표로 생성되어 유포된 이야기입니다. 특정 식자재를 지속 섭취한다고 해서 체취가 즉시 해당 향으로 치환된다는 검증된 연구 보고나 의학적 정론은 없습니다.',
    tips: [
      '개인의 직관적 체험기나 입소문 형태의 글은 가벼운 소문 또는 상업 광고 목적일 수 있습니다.',
      '식품의약품안전처나 전문 연구소 등 공신력 있는 의학 정보망의 정규 검증 칼럼을 확보하십시오.',
    ],
    sources: [
      { name: '국가과학기술연구회', url: 'https://www.nst.re.kr' },
      { name: '식품의약품안전처 (식약처)', url: 'https://www.mfds.go.kr' },
    ],
  },
]

export const MASTER_QUIZZES: Quiz[] = [
  {
    question:
      "포털 블로그나 SNS에서 발견한 '한 달 만에 특별한 운동 없이 15kg 책임 감량 기적의 식품 출시!'라는 광고 글의 적절한 평가는?",
    options: [
      { text: '🟢 초록 (수많은 추천수가 증명하므로 즉시 신뢰함)', isCorrect: false },
      { text: '🟡 노랑 (구매 후 부작용이 생기면 환불하면 됨)', isCorrect: false },
      { text: '🔴 빨강 (공인 임상 결과가 누락된 과장/허위 광고 의심)', isCorrect: true },
    ],
    comment:
      '단기간에 상식 밖의 극적인 효과를 약속하며 빠른 결제 및 가입을 자극하는 글은 전형적인 허위·과장 광고일 가능성이 매우 높습니다.',
  },
  {
    question: '일상 기획서나 정식 문서를 구성하기 위해 통계 자료를 발췌할 때 가장 신뢰하기 적절한 웹사이트 주소는?',
    options: [
      { text: '조회수가 많은 유명 인플루언서의 개인 블로그 주소', isCorrect: false },
      { text: "주소 끝자리가 '.go.kr' 또는 '.re.kr'로 끝나는 국가 기관 및 정부 출연 연구소", isCorrect: true },
      { text: '해외 커뮤니티 자유 게시판의 익명 번역 포스팅 주소', isCorrect: false },
    ],
    comment:
      "'.go.kr'(정부기관), '.re.kr'(공립연구소) 도메인은 국가 법적 가이드에 의거하여 철저히 검증된 데이터를 제공하므로 가장 안전합니다.",
  },
  {
    question:
      "모바일 단체 대화방에서 공유된 '내일부터 신종 세금 제도 도입으로 전국 모든 결제 거래에 추가 과세 부과 확정!' 메시지를 받았을 때의 올바른 대응은?",
    options: [
      { text: '가까운 지인들에게 불이익이 없도록 단체방에 바로 포워딩하여 신속히 전파한다.', isCorrect: false },
      { text: '기획재정부나 국세청 홈페이지 공지사항 또는 언론 보도 팩트체크 기사를 조회해본다.', isCorrect: true },
      { text: '포털의 실시간 카페 댓글 여론을 살펴보고 세금이 부과되는 것이 확실하다고 생각한다.', isCorrect: false },
    ],
    comment:
      '메신저 유포 정보는 허위 왜곡 소문일 위험이 농후하므로, 전파 이전에 정식 행정 공시나 공식 기사를 대조하는 시민성이 필요합니다.',
  },
  {
    question: '오픈형 온라인 백과사전(나무위키, 위키백과 등)을 참고할 때 미디어 시민이 취해야 할 가장 합리적인 태도는?',
    options: [
      { text: '수많은 대중이 유기적으로 합의하여 실시간 수정하므로 무조건적인 무오류 지표로 신봉한다.', isCorrect: false },
      {
        text: '유용한 흐름 정리와 맥락 파악에 요긴한 참고 데이터로 쓰되, 중요 수치는 공식 정형 보고서나 학술 사전에서 한 번 더 확인한다.',
        isCorrect: true,
      },
      { text: '신뢰를 담보하기 힘든 일탈 정보가 기재될 소지가 많으므로 일절 유입 및 검색 자체를 금기시한다.', isCorrect: false },
    ],
    comment:
      '오픈 위키는 시의성과 대중적 맥락 파악에는 뛰어나지만 대중이 상시 수정할 수 있어 일시적인 편향이나 오류가 잔존할 위험이 있습니다.',
  },
  {
    question:
      '대화형 인공지능(ChatGPT, Gemini 등) 비서가 특정 비즈니스 법률이나 논란적 학설에 대해 일목요연하고 정연하게 설명해 준 내용은 사실일까요?',
    options: [
      { text: '첨단 컴퓨터 분석망의 조합 결과이므로 의심 없이 완전무결한 팩트이다.', isCorrect: false },
      {
        text: "인공지능 모델도 확률적으로 매끄러운 오답 문장을 지어내는 '환각 현상'이 있으므로 반드시 원문 법령 등을 교차 확인해야 한다.",
        isCorrect: true,
      },
      { text: '단순 문법적 탈자가 개입될 뿐, 지식 논리 자체에 거짓 사실이 배치되는 정황은 생기지 않는다.', isCorrect: false },
    ],
    comment:
      '생성형 AI는 그럴듯한 작문 성능에 집중된 언어 모델이므로 존재하지 않는 거짓 자료나 선례를 꾸며내 대답하는 AI 환각(Hallucination) 오류가 존재합니다.',
  },
  ...EXTRA_QUIZZES,
]

export const RANK_INFOS: RankInfo[] = [
  {
    id: 'master',
    title: '리터러시 마스터 🏆',
    scoreRange: '5점 만점',
    desc: '모든 디지털 지식을 정밀하게 판독하는 최고의 미디어 지성!',
    bgColor: 'bg-emerald-50 border-emerald-300 text-emerald-800',
    highlightColor: 'ring-4 ring-emerald-500 shadow-emerald-200 bg-emerald-50 border-emerald-400 scale-105',
    badgeColor: 'bg-emerald-500 text-white',
    checkFn: (score) => score === 5,
    blueText:
      '완벽한 성취입니다! 주변 지인과 조직 내에서 가짜 뉴스로 인한 비즈니스 및 소통 왜곡이 발생하지 않도록 돕는 든든한 팩트 리더로 활동해 보세요.',
  },
  {
    id: 'guardian',
    title: '팩트 가디언 🛡️',
    scoreRange: '3 ~ 4점',
    desc: '허위 정보의 함정을 지혜롭게 피해내고 합리적 자료를 구성하는 우수 시민!',
    bgColor: 'bg-blue-50 border-blue-200 text-blue-800',
    highlightColor: 'ring-4 ring-blue-500 shadow-blue-200 bg-blue-50 border-blue-400 scale-105',
    badgeColor: 'bg-blue-600 text-white',
    checkFn: (score) => score >= 3 && score < 5,
    blueText:
      '매우 안정적이고 우수한 안목입니다. 알고리즘과 AI 응답에 약간의 비판적 검토 필터를 더 가미하면 완벽한 마스터 수준에 오릅니다.',
  },
  {
    id: 'detective',
    title: '정보 탐정 🔍',
    scoreRange: '1 ~ 2점',
    desc: '인터넷 기사나 입소문 중 모호한 지점에 탐구 의문을 제기하기 시작한 지망생!',
    bgColor: 'bg-amber-50 border-amber-200 text-amber-800',
    highlightColor: 'ring-4 ring-amber-500 shadow-amber-200 bg-amber-50 border-amber-400 scale-105',
    badgeColor: 'bg-amber-500 text-amber-950',
    checkFn: (score) => score >= 1 && score < 3,
    blueText:
      '좋은 디지털 분별력의 초석이 마련되었습니다. 도메인 유형 검토 및 1차 원문 소스 추적 습관을 덧붙여 안목을 강화해 보세요.',
  },
  {
    id: 'rookie',
    title: '초보 분석가 🌱',
    scoreRange: '0점',
    desc: '인터넷의 소문을 무비판적으로 신봉하기 쉬운 단계. 건강한 비판 훈련이 권장됩니다.',
    bgColor: 'bg-slate-50 border-slate-200 text-slate-600',
    highlightColor: 'ring-4 ring-slate-400 shadow-slate-100 bg-slate-50 border-slate-400 scale-105',
    badgeColor: 'bg-slate-500 text-white',
    checkFn: (score) => score === 0,
    blueText:
      '허위 정보나 편향된 알고리즘 마케팅에 노출될 우려가 다분합니다. 정보의 참과 거짓을 걸러내는 리터러시 팁을 숙지하고 한 걸음씩 레벨업해 봅시다!',
  },
]

export function getRankTitle(score: number) {
  if (score === 5) return '리터러시 마스터 🏆'
  if (score >= 3) return '팩트 가디언 🛡️'
  if (score >= 1) return '정보 탐정 🔍'
  return '초보 분석가 🌱'
}

const RED_FLAGS =
  /(던졌다|외계인|음모|100%|충격|비밀|기적의|만병통치|일루미나티|무료배포|공짜로|인류최초|암투병 완치|조작|해킹|비공개)/i
const GREEN_FLAGS = /(따르면|의하면|통계|법률|조사결과|보고서|공식|학술지|발표에|헌법|연구팀|정부)/i

export function analyzeText(inputText: string): FactCheckResult {
  const cleaned = inputText.replace(/\s+/g, '')

  if (cleaned.includes('세종대왕') && (cleaned.includes('맥북') || cleaned.includes('던짐'))) {
    return SAMPLE_CASES[0]
  }
  if (cleaned.includes('독도') && cleaned.includes('경상북도')) {
    return SAMPLE_CASES[1]
  }
  if (cleaned.includes('바나나') && (cleaned.includes('냄새') || cleaned.includes('향기'))) {
    return SAMPLE_CASES[2]
  }

  if (RED_FLAGS.test(inputText)) {
    return {
      id: 'dynamic-red',
      title: '🔍 디지털 연구소 분석',
      text: inputText,
      category: 'RED',
      summary: '검증되지 않은 극단적인 표현이나 출처 없는 루머 문맥이 감지되었습니다.',
      desc: '기재하신 텍스트는 인과 규명이 유실된 대표적인 인터넷 상업성 왜곡 루머이거나 원천 사실 가짜 정보의 형태를 띠고 있으니 인용 시 유의하십시오.',
      tips: [
        '자극적인 대자보 어조나 극적인 100% 보장성 부사에 휘말리지 마십시오.',
        '인터넷 뉴스 기사 탭에서 정식 취재 보도가 존재했는지 상호 대조해 보세요.',
      ],
      sources: [
        { name: '네이버 지식백과', url: 'https://terms.naver.com' },
        { name: '국립중앙도서관 데이터베이스', url: 'https://www.nl.go.kr' },
      ],
    }
  }

  if (GREEN_FLAGS.test(inputText)) {
    return {
      id: 'dynamic-green',
      title: '🔍 디지털 연구소 분석',
      text: inputText,
      category: 'GREEN',
      summary: '신뢰할 만한 인용 어조와 공적인 근거 요소를 바탕으로 작성된 정론형 서술입니다.',
      desc: '자료의 출처 명세, 국가 공공 데이터, 전문 통계 지위 등이 정교하게 명기되어 신뢰할 수 있는 사실 관계 범주에 가깝습니다.',
      tips: [
        '제시된 명제의 유효 기한(발행 날짜)이 너무 노후한 것은 아닌지 체크하십시오.',
        '출처로 규정된 부처가 실재 행정 조직 주소로 운영되는지 상호 확인해 보세요.',
      ],
      sources: [
        { name: '대한민국 정책브리핑 뉴스', url: 'https://www.korea.kr' },
        { name: 'KOSIS 국가통계포털', url: 'https://kosis.kr' },
      ],
    }
  }

  return {
    id: 'dynamic-yellow',
    title: '🔍 디지털 연구소 분석',
    text: inputText,
    category: 'YELLOW',
    summary: '객관적인 증명이나 신뢰할 만한 출처 데이터 보강이 요구되는 글의 구조입니다.',
    desc: '글 본연에 유해 소지는 전무하지만, 기재된 데이터의 원안 조사 주체나 명백한 수치가 누락된 개인의 체험 소감 또는 카페 입소문에 속할 여지가 큽니다.',
    tips: [
      '글에 포함된 중점 어휘를 정밀 학술 사전 창에 대입하여 대조해 보세요.',
      '익명 단체방이나 온라인 수다 채널을 통해 가볍게 생산된 글은 아닌지 의심해 보십시오.',
    ],
    sources: [
      { name: '네이버 지식백과', url: 'https://terms.naver.com' },
      { name: '국립중앙도서관 웹 아카이브', url: 'https://www.nl.go.kr' },
    ],
  }
}

export const THEME_STYLES: Record<
  Category,
  { bgColor: string; borderColor: string; textColor: string; badgeBg: string; statusText: string; statusLabel: string }
> = {
  GREEN: {
    bgColor: 'bg-emerald-50/95',
    borderColor: 'border-emerald-300',
    textColor: 'text-emerald-800',
    badgeBg: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    statusText: '안전 (녹색 신호등)',
    statusLabel: '🟢 검증 완료! 안심하고 인용하셔도 좋은 정론입니다.',
  },
  YELLOW: {
    bgColor: 'bg-amber-50/95',
    borderColor: 'border-amber-300',
    textColor: 'text-amber-800',
    badgeBg: 'bg-amber-100 text-amber-800 border-amber-200',
    statusText: '주의 (노란색 신호등)',
    statusLabel: '🟡 사실 유무 교차 점검이 권장되는 주의 영역입니다.',
  },
  RED: {
    bgColor: 'bg-rose-50/95',
    borderColor: 'border-rose-300',
    textColor: 'text-rose-800',
    badgeBg: 'bg-rose-100 text-rose-800 border-rose-200',
    statusText: '검증 필요 (빨간색 신호등)',
    statusLabel: '🔴 가짜 소문이거나 사실의 악의적 위조가 의심됩니다!',
  },
}
