import { getRankTitle } from '@/lib/fact-check-data'

export function SiteHeader({ latestScore }: { latestScore: number | null }) {
  const scrollToQuiz = () => {
    document.getElementById('quiz-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-sm py-4 px-6">
      <div className="max-w-4xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-sky-600 p-2.5 rounded-xl text-white font-black" aria-hidden="true">
            🛡️
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-800 tracking-tight flex items-center gap-2">
              디지털 팩트체크 가이드
              <span className="text-[10px] bg-sky-50 text-sky-700 border border-sky-200 font-bold px-2 py-0.5 rounded-full">
                디지털 정보 연구소
              </span>
            </h1>
            <p className="text-xs text-slate-500 font-medium">정보 검증 및 건강한 데이터 식별력 진단 플랫폼</p>
          </div>
        </div>

        <div className="hidden sm:block">
          {latestScore !== null ? (
            <div className="flex items-center gap-2 bg-sky-50 px-3.5 py-1.5 rounded-lg border border-sky-200">
              <span className="text-xs font-semibold text-slate-600">나의 진단 등급:</span>
              <span className="text-xs font-bold text-sky-700">{getRankTitle(latestScore)}</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={scrollToQuiz}
              className="flex items-center gap-2 bg-amber-50 hover:bg-amber-100 text-amber-800 px-3.5 py-1.5 rounded-lg border border-amber-200 transition-all font-bold text-xs cursor-pointer"
            >
              {'📋 디지털 정보 판별 등급 테스트 하러가기 ➔'}
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
