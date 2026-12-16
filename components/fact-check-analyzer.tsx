
'use client'

import { useState } from 'react'
import {
  SAMPLE_CASES,
  THEME_STYLES,
  findUrl,
  type ExtractedPage,
  type FactCheckResult,
} from '@/lib/fact-check-data'

const SAMPLE_LINK = 'https://dokdo.mofa.go.kr'

export function FactCheckAnalyzer() {
  const [inputText, setInputText] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [result, setResult] = useState<FactCheckResult | null>(null)
  const [warning, setWarning] = useState<string | null>(null)

  const detectedUrl = findUrl(inputText)

  const reset = () => {
    setInputText('')
    setResult(null)
    setWarning(null)
  }

  const handleAnalyze = async () => {
    if (!inputText.trim()) {
      setWarning('⚠️ 분석할 문장이나 링크를 입력해 주세요.')
      return
    }

    setWarning(null)
    setIsLoading(true)
    setResult(null)

    try {
      let analysisText = inputText
      let extractedPage: ExtractedPage | null = null

      // URL이면 먼저 페이지 내용 추출
      if (detectedUrl) {
        const extractResponse = await fetch('/api/extract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: detectedUrl }),
        })

        const pageData = await extractResponse.json() as ExtractedPage & {
          error?: string
        }

        if (!extractResponse.ok) {
          throw new Error(
            pageData.error ?? '링크 내용을 가져오지 못했습니다.'
          )
        }

        extractedPage = pageData

        analysisText = [
          pageData.title,
          pageData.description,
          pageData.text,
        ]
          .filter(Boolean)
          .join('\n\n')
          .slice(0, 4000)

        if (!analysisText.trim()) {
          throw new Error('분석할 페이지 내용이 없습니다.')
        }
      }

      // AI 분석 API 호출
      const response = await fetch('/api/extract/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: analysisText }),
      })

      const data = await response.json() as FactCheckResult & {
        error?: string
      }

      if (!response.ok) {
        throw new Error(data.error ?? 'AI 분석에 실패했습니다.')
      }

      if (extractedPage && detectedUrl) {
        setResult({
          ...data,
          text: extractedPage.title || detectedUrl,
          link: {
            url: detectedUrl,
            hostname: extractedPage.hostname,
          } as FactCheckResult['link'],
        })
      } else {
        setResult(data)
      }
    } catch (error) {
      setWarning(
        `⚠️ ${error instanceof Error ? error.message : '분석 중 오류가 발생했습니다.'}`
      )
    } finally {
      setIsLoading(false)
    }
  }

  const theme = result ? THEME_STYLES[result.category] : null

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 md:p-8 mb-8 relative overflow-hidden">
      <div className="flex items-center gap-2 border-b border-slate-100 pb-4 mb-5">
        <span className="text-xl" aria-hidden="true">
          🧐
        </span>

        <h3 className="text-sm md:text-base font-bold text-slate-800">
          {isLoading
            ? 'AI 주장 분석 중'
            : result
              ? 'AI 주장 분석 결과'
              : '검증할 내용 입력 및 예제 탐색'}
        </h3>
      </div>

      {warning && (
        <div
          role="alert"
          className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold rounded-xl"
        >
          {warning}
        </div>
      )}

      {isLoading ? (
        <div
          className="py-8 text-center min-h-[300px] flex flex-col justify-center items-center"
          aria-live="polite"
        >
          <div className="w-12 h-12 border-4 border-sky-500 border-t-transparent rounded-full animate-spin mb-4" />

          <h4 className="text-sm font-bold text-slate-800 mb-2">
            디지털 팩트체크 AI 분석 단계
          </h4>

          <p className="text-xs text-slate-400 mt-2">
            {detectedUrl
              ? '링크의 페이지 내용을 가져와 분석하고 있습니다.'
              : 'AI가 입력한 주장의 의미와 사실 여부를 분석하고 있습니다.'}
          </p>

          <p className="text-[10px] text-slate-400 mt-3">
            분석 결과에는 오류가 있을 수 있습니다.
          </p>
        </div>
      ) : result && theme ? (
        <div className={`rounded-xl border p-5 md:p-6 ${theme.bgColor} ${theme.borderColor}`}>
          <div className="bg-white/80 p-3 rounded-lg border border-slate-200/50 mb-5 text-xs">
            <span className="font-bold text-slate-500 block mb-0.5">
              {result.link ? '분석한 링크:' : '분석한 내용:'}
            </span>

            <p className="text-slate-700 italic font-medium">
              {`"${result.text}"`}
            </p>

            {result.link && (
              <a
                href={result.link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1.5 inline-block text-sky-700 font-bold underline underline-offset-2 break-all"
              >
                {result.link.hostname} ↗
              </a>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-5 items-start">
            <div className="md:col-span-1 bg-white p-4 rounded-xl border border-slate-200 flex flex-col items-center text-center">
              <div className="text-3xl mb-2" aria-hidden="true">
                🤖
              </div>

              <div className="font-black text-xs text-slate-800">
                팩트봇 (FactBot)
              </div>

              <span className="text-[10px] bg-slate-100 text-slate-800 font-bold px-1.5 py-0.5 rounded-md mt-1">
                AI 리터러시 가이드
              </span>

              <p className="text-[11px] text-slate-500 mt-2.5 leading-relaxed">
                {'"AI 모델을 활용한 주장 분석 결과입니다."'}
              </p>

              <div className="mt-4 pt-3 border-t border-rose-100 text-[10px] text-rose-500 font-bold leading-normal text-left">
                ⚠️ 안내: 이 결과는 AI의 분석을 바탕으로 제공됩니다. 외부 자료를 직접 대조한 결과가 아닐 수 있으며, 중요한 정보는 신뢰할 수 있는 원문 자료를 추가로 확인하세요.
              </div>
            </div>

            <div className="md:col-span-3 flex flex-col gap-4">
              <div>
                <span className={`inline-block text-xs font-bold px-2.5 py-1 rounded-md border mb-2 ${theme.badgeBg}`}>
                  {theme.statusText}
                </span>

                <h4 className={`text-lg font-black ${theme.textColor}`}>
                  {theme.statusLabel}
                </h4>

                <p className="text-slate-800 font-bold text-sm bg-white p-3.5 rounded-xl border border-slate-200/50 mt-2 leading-relaxed">
                  {result.summary}
                </p>
              </div>

              <div className="flex flex-col gap-1">
                <h5 className="text-xs font-black text-slate-500">
                  📖 분석 내용 및 판정 이유
                </h5>

                <p className="text-slate-600 text-xs md:text-sm leading-relaxed bg-white/60 p-3.5 rounded-xl border border-dashed border-slate-200">
                  {result.desc}
                </p>
              </div>

              <div className="flex flex-col gap-1">
                <h5 className="text-xs font-black text-slate-500">
                  ✅ 추가 확인을 위한 리터러시 팁
                </h5>

                <ul className="flex flex-col gap-1 bg-white p-3.5 rounded-xl border border-slate-100 text-xs">
                  {result.tips.map((tip, index) => (
                    <li
                      key={`${index}-${tip}`}
                      className="text-slate-700 flex items-start"
                    >
                      <span className="text-sky-500 mr-1.5 font-bold" aria-hidden="true">
                        •
                      </span>

                      <span className="leading-relaxed">{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-col gap-1.5">
                <h5 className="text-xs font-black text-slate-500">
                  🔗 참고 출처
                </h5>

                <div className="flex flex-wrap gap-1.5">
                  {result.sources.map((src) => (
                    <a
                      key={src.url}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-xs bg-white text-slate-700 border border-slate-200 font-bold px-3 py-2 rounded-lg hover:bg-sky-600 hover:text-white transition-colors"
                    >
                      {src.name} ↗
                    </a>
                  ))}
                </div>

                {result.sources.length === 0 && (
                  <p className="text-xs text-slate-400">
                    별도로 확인된 참고 출처가 없습니다. 신뢰할 수 있는 원문 자료를 추가로 확인해 주세요.
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-200/60 flex justify-end">
            <button
              type="button"
              onClick={reset}
              className="bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold py-2.5 px-4 rounded-lg cursor-pointer"
            >
              🔄 새로운 내용 분석하기
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          <label htmlFor="fact-input" className="sr-only">
            분석할 내용
          </label>

          <textarea
            id="fact-input"
            className="w-full h-44 p-4 border border-slate-200 rounded-xl focus:border-sky-500 focus:ring-4 focus:ring-sky-100 outline-none text-slate-700 text-sm md:text-base resize-none placeholder:text-slate-400 font-medium leading-relaxed"
            placeholder="검증할 주장, 기사, SNS 소문, AI 답변 또는 링크(https://...)를 입력해 보세요."
            value={inputText}
            onChange={(e) => {
              setInputText(e.target.value)
              if (e.target.value.trim()) setWarning(null)
            }}
          />

          <div className="-mt-3 flex flex-wrap items-center gap-2 text-[11px] font-bold">
            {detectedUrl ? (
              <span className="bg-sky-50 text-sky-700 border border-sky-200 px-2 py-1 rounded-md break-all">
                🔗 링크 감지됨: 페이지 내용을 가져와 분석합니다.
              </span>
            ) : (
              <>
                <span className="text-slate-400">
                  웹페이지 링크도 분석할 수 있어요.
                </span>

                <button
                  type="button"
                  onClick={() => {
                    setInputText(SAMPLE_LINK)
                    setWarning(null)
                  }}
                  className="text-sky-700 underline underline-offset-2 cursor-pointer"
                >
                  예시 링크 넣어보기
                </button>
              </>
            )}
          </div>

          <div>
            <p className="text-xs font-bold text-slate-500 mb-2.5">
              💡 리터러시 분석 예제 모음 (클릭하면 자동 입력됩니다):
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {SAMPLE_CASES.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => {
                    setInputText(item.text)
                    setWarning(null)
                  }}
                  aria-pressed={inputText === item.text}
                  className={`text-left text-xs font-bold p-3 rounded-xl border transition-all cursor-pointer ${
                    inputText === item.text
                      ? 'bg-sky-50 border-sky-500 text-sky-800'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span className="block font-black text-slate-800 mb-1">
                    {item.title}
                  </span>

                  <span className="block font-normal text-slate-500 leading-tight text-[11px] line-clamp-2">
                    {item.text}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 flex gap-3">
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={isLoading}
              className="flex-1 bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white font-bold py-3.5 px-6 rounded-xl transition-all text-sm md:text-base cursor-pointer"
            >
              🔍 AI에게 주장 분석 요청하기
            </button>

            {inputText && (
              <button
                type="button"
                onClick={reset}
                className="bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold px-4 rounded-xl text-xs cursor-pointer"
              >
                지우기
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
