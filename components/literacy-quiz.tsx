'use client'

import { useEffect, useState } from 'react'
import { MASTER_QUIZZES, RANK_INFOS, type Quiz } from '@/lib/fact-check-data'

function shuffle<T>(items: T[]) {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function drawSession(): Quiz[] {
  return shuffle(MASTER_QUIZZES)
    .slice(0, 5)
    .map((quiz) => ({ ...quiz, options: shuffle(quiz.options) }))
}

export function LiteracyQuiz({ onFinish }: { onFinish: (score: number) => void }) {
  const [quizzes, setQuizzes] = useState<Quiz[]>(MASTER_QUIZZES.slice(0, 5))
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [feedback, setFeedback] = useState('')
  const [score, setScore] = useState(0)
  const [finished, setFinished] = useState(false)

  const startSession = () => {
    setQuizzes(drawSession())
    setIndex(0)
    setSelected(null)
    setFeedback('')
    setScore(0)
    setFinished(false)
  }

  // Shuffle on the client only to avoid a server/client hydration mismatch.
  useEffect(() => {
    setQuizzes(drawSession())
  }, [])

  const answered = selected !== null
  const current = quizzes[index]

  const handleAnswer = (optionIdx: number, isCorrect: boolean) => {
    if (answered) return
    setSelected(optionIdx)
    if (isCorrect) {
      setScore((s) => s + 1)
      setFeedback('🎉 올바른 분석입니다! 정확한 팩트 체크 안목을 보여주셨어요.')
    } else {
      setFeedback('💡 아쉽게도 정답이 아닙니다. 아래 설명된 교차 검증 팁을 참고해 보세요.')
    }
  }

  const handleNext = () => {
    if (index < quizzes.length - 1) {
      setIndex((i) => i + 1)
      setSelected(null)
      setFeedback('')
    } else {
      setFinished(true)
      onFinish(score)
    }
  }

  return (
    <section id="quiz-section" className="scroll-mt-24 bg-slate-100 border border-slate-200 rounded-2xl p-5 md:p-8">
      <div className="flex items-center justify-between gap-3 mb-4 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="text-xl" aria-hidden="true">
            🎮
          </span>
          <div>
            <h3 className="text-sm md:text-base font-bold text-slate-800 leading-none">
              디지털 리터러시 진단 퀴즈 (무작위 5선)
            </h3>
            <p className="text-[11px] text-slate-500 mt-1">50개 문항 데이터베이스에서 무작위로 추출된 5개 문항을 풀어보세요.</p>
          </div>
        </div>
        <div className="shrink-0 bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-black text-slate-700">
          🏆 현재 점수: {score} / {quizzes.length}
        </div>
      </div>

      {!finished ? (
        <div className="bg-white p-4 md:p-6 rounded-xl border border-slate-200">
          <div className="text-xs text-slate-500 font-bold mb-4 border-b border-slate-50 pb-2">
            문항 {index + 1} / {quizzes.length}
          </div>

          <p className="text-sm md:text-base font-bold text-slate-800 mb-4 leading-relaxed">Q. {current.question}</p>

          <div className="grid grid-cols-1 gap-2.5">
            {current.options.map((option, idx) => {
              let style = 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              if (answered) {
                if (option.isCorrect) style = 'bg-emerald-50 border-emerald-400 text-emerald-800'
                else if (selected === idx) style = 'bg-rose-50 border-rose-300 text-rose-800'
                else style = 'bg-slate-50 border-slate-100 text-slate-400 opacity-60'
              }
              return (
                <button
                  type="button"
                  key={option.text}
                  disabled={answered}
                  onClick={() => handleAnswer(idx, option.isCorrect)}
                  className={`w-full text-left p-3.5 rounded-lg border font-bold text-xs md:text-sm transition-all flex items-center justify-between cursor-pointer disabled:cursor-default ${style}`}
                >
                  <span className="pr-4 leading-normal">{option.text}</span>
                  {answered && option.isCorrect && (
                    <span className="shrink-0 text-emerald-600 text-[10px] font-bold bg-emerald-100 border px-2 py-0.5 rounded">
                      정답
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          {answered && (
            <div className="mt-4 p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700" aria-live="polite">
              <p className="font-extrabold text-slate-800 mb-1">{feedback}</p>
              <p className="leading-relaxed text-slate-500 font-medium">{current.comment}</p>
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={handleNext}
                  className="bg-slate-800 hover:bg-slate-900 text-white font-bold px-4 py-2 rounded-lg text-xs cursor-pointer"
                >
                  {index === quizzes.length - 1 ? '최종 결과 진단하기' : '다음 문제 ➡️'}
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white p-6 md:p-8 rounded-xl border border-slate-200 text-center flex flex-col gap-6">
          <span className="text-5xl block" aria-hidden="true">
            🏆
          </span>
          <div>
            <h4 className="text-lg md:text-xl font-extrabold text-slate-800">디지털 팩트체크 진단 완료!</h4>
            <p className="text-slate-500 text-xs md:text-sm max-w-md mx-auto leading-relaxed mt-1">
              5개의 엄선된 진단 문제를 마쳤습니다. 판단 등급은 아래와 같습니다.
            </p>
          </div>

          <div className="inline-flex bg-sky-50 border border-sky-100 rounded-xl px-5 py-3 text-xs md:text-sm text-sky-800 font-bold items-center gap-2 mx-auto">
            <span>내 최종 정답 수:</span>
            <span className="bg-sky-600 text-white font-black px-3 py-1 rounded-md text-sm">{score} / 5 개</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
            {RANK_INFOS.map((rank) => {
              const isCurrent = rank.checkFn(score)
              return (
                <div
                  key={rank.id}
                  className={`p-4 rounded-xl border transition-all ${
                    isCurrent ? `${rank.highlightColor} border-transparent` : `${rank.bgColor} opacity-60 border-dashed`
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <h5 className="font-extrabold text-sm">{rank.title}</h5>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${rank.badgeColor}`}>
                      {rank.scoreRange}
                    </span>
                  </div>
                  <p className="text-xs font-semibold mb-2">{rank.desc}</p>
                  {isCurrent && (
                    <div className="mt-2 pt-2 border-t border-slate-200/50 text-[11px] font-bold text-sky-700">
                      {rank.blueText}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          <div className="pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={startSession}
              className="bg-slate-800 hover:bg-slate-900 text-white font-bold py-3 px-6 rounded-lg text-xs cursor-pointer"
            >
              🔄 새로운 문항으로 다시 진단받기
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
