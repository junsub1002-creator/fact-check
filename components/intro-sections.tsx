const PRINCIPLES = [
  {
    step: '01',
    color: 'bg-rose-100 text-rose-700',
    title: '지능형 AI 실시간 분석',
    body: '사용자가 입력한 문맥을 분석하여 문장 속에 왜곡이나 정보 공백(환각 오류 등)이 있는지 연산합니다.',
  },
  {
    step: '02',
    color: 'bg-emerald-100 text-emerald-700',
    title: '공인 사료 비교 검토',
    body: '공공 데이터 지표, 대한민국 국가 포털, 전문 사전 등과 지능형 검색 네트워크를 가동하여 체크합니다.',
  },
  {
    step: '03',
    color: 'bg-sky-100 text-sky-700',
    title: '안심 판정 리포트 수립',
    body: '안전·주의·검증필요의 신호등 등급과 더불어 정보 검색 꿀팁과 유용한 1차 레퍼런스 출처를 제공합니다.',
  },
]

export function IntroBanner() {
  return (
    <section className="bg-slate-900 rounded-2xl p-6 md:p-8 text-white shadow-md mb-8">
      <div className="max-w-2xl">
        <span className="inline-block bg-sky-500/20 text-sky-400 text-xs font-bold px-3 py-1 rounded-full mb-3 border border-sky-500/30">
          ✨ 디지털 시대를 똑똑하게 항해하는 힘, 미디어 시민 리터러시
        </span>
        <h2 className="text-2xl md:text-4xl font-black leading-tight mb-2 text-balance">
          내가 만나는 미디어 정보,
          <br />
          정말 신뢰하고 인용해도 될까요?
        </h2>
        <p className="text-slate-300 text-xs md:text-sm leading-relaxed">
          정보의 근거가 모호하거나 가짜 뉴스로 의심될 때는 아래 분석 상자에 글을 입력해보세요.
          <br />
          디지털 팩트체크 AI 가이드가 객관적인 학술 검토 원리에 기반해 정보 무결성 진단을 도와드릴게요.
        </p>
      </div>
    </section>
  )
}

export function Principles() {
  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 md:p-6 mb-8">
      <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-3">
        <span className="text-xl" aria-hidden="true">
          ⚙️
        </span>
        <div>
          <h3 className="text-sm md:text-base font-bold text-slate-800">디지털 신뢰도 판별 원리</h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            시스템이 어떻게 실시간 명제 비교와 출처 검증을 수행하는지 공개합니다.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {PRINCIPLES.map((p) => (
          <div key={p.step} className="bg-slate-50 p-4 rounded-xl border border-slate-200/60 flex items-start gap-3">
            <div className={`${p.color} p-2 rounded-lg font-bold text-xs mt-0.5`}>{p.step}</div>
            <div className="flex flex-col gap-1">
              <h4 className="text-xs font-bold text-slate-800">{p.title}</h4>
              <p className="text-[11px] text-slate-500 leading-relaxed">{p.body}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
