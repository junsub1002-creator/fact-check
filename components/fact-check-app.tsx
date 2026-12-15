'use client'

import { useState } from 'react'
import { SiteHeader } from '@/components/site-header'
import { IntroBanner, Principles } from '@/components/intro-sections'
import { FactCheckAnalyzer } from '@/components/fact-check-analyzer'
import { LiteracyQuiz } from '@/components/literacy-quiz'

export function FactCheckApp() {
  const [latestScore, setLatestScore] = useState<number | null>(null)

  return (
    <div className="min-h-screen bg-[#F4F8FC] text-slate-800">
      <SiteHeader latestScore={latestScore} />
      <main className="max-w-4xl mx-auto py-8 px-4 pb-24">
        <IntroBanner />
        <Principles />
        <FactCheckAnalyzer />
        <LiteracyQuiz onFinish={setLatestScore} />
      </main>
      <footer className="bg-white border-t border-slate-200 py-8 px-4 text-center text-[11px] text-slate-400">
        <p className="font-bold text-slate-500">
          © 2026 디지털 팩트체크 가이드 (Fact-Check Guide). All Rights Reserved.
        </p>
      </footer>
    </div>
  )
}
