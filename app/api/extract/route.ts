import { NextResponse } from 'next/server'
import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'

const MAX_BYTES = 2_000_000
const MAX_TEXT_LENGTH = 1500
const FETCH_TIMEOUT_MS = 8000

function isPrivateAddress(ip: string) {
  if (ip === '::1' || ip === '::' || ip.startsWith('fc') || ip.startsWith('fd') || ip.startsWith('fe80')) return true
  const v4 = ip.startsWith('::ffff:') ? ip.slice(7) : ip
  if (isIP(v4) !== 4) return false
  const [a, b] = v4.split('.').map(Number)
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a >= 224
  )
}

async function assertPublicHost(hostname: string) {
  if (hostname === 'localhost' || hostname.endsWith('.local') || hostname.endsWith('.internal')) {
    throw new Error('허용되지 않는 주소입니다.')
  }
  const addresses = isIP(hostname) ? [{ address: hostname }] : await lookup(hostname, { all: true })
  if (addresses.some(({ address }) => isPrivateAddress(address))) {
    throw new Error('허용되지 않는 주소입니다.')
  }
}

function decodeEntities(text: string) {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(Number.parseInt(code, 16)))
}

function getMeta(html: string, key: string) {
  const patterns = [
    new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]*content=["']([^"']*)["']`, 'i'),
    new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${key}["']`, 'i'),
  ]
  for (const pattern of patterns) {
    const match = html.match(pattern)
    if (match?.[1]) return decodeEntities(match[1]).trim()
  }
  return ''
}

function extractContent(html: string) {
  const title =
    getMeta(html, 'og:title') || decodeEntities(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '').trim()
  const description = getMeta(html, 'og:description') || getMeta(html, 'description')

  const body = html
    .replace(/<(script|style|noscript|svg|nav|header|footer|form|iframe)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
  const paragraphs = [...body.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
    .map((m) => decodeEntities(m[1].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim())
    .filter((p) => p.length > 20)

  const bodyText = Array.from(paragraphs.join(' ')).slice(0, MAX_TEXT_LENGTH).join('')
  return { title, description, bodyText }
}

function tryDecode(bytes: Uint8Array, label: string) {
  try {
    return new TextDecoder(label, { fatal: true }).decode(bytes)
  } catch {
    return null
  }
}

function decodeHtml(contentType: string | null, bytes: Uint8Array) {
  const fromHeader = contentType?.match(/charset=["']?([\w-]+)/i)?.[1]
  const head = new TextDecoder('latin1').decode(bytes.slice(0, 16384))
  const fromMeta = head.match(/<meta[^>]+charset\s*=\s*["']?\s*([\w-]+)/i)?.[1]

  // Korean sites frequently mislabel EUC-KR pages, so verify each candidate strictly before accepting it.
  const candidates = [fromHeader, fromMeta, 'utf-8', 'euc-kr'].filter(Boolean) as string[]
  for (const label of candidates) {
    const decoded = tryDecode(bytes, label)
    if (decoded !== null) return decoded
  }
  return new TextDecoder('utf-8').decode(bytes)
}

async function readLimited(response: Response) {
  const reader = response.body?.getReader()
  if (!reader) return new Uint8Array()
  const chunks: Uint8Array[] = []
  let total = 0
  while (total < MAX_BYTES) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    total += value.length
  }
  await reader.cancel().catch(() => {})
  const bytes = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.length
  }
  return bytes
}

export async function POST(request: Request) {
  let target: URL
  try {
    const { url } = (await request.json()) as { url?: string }
    target = new URL(String(url ?? '').trim())
    if (target.protocol !== 'http:' && target.protocol !== 'https:') throw new Error()
  } catch {
    return NextResponse.json({ error: '올바른 링크 주소(http/https)를 입력해 주세요.' }, { status: 400 })
  }

  try {
    let current = target
    let response: Response | null = null
    for (let redirects = 0; redirects < 5; redirects++) {
      await assertPublicHost(current.hostname)
      response = await fetch(current, {
        redirect: 'manual',
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; FactCheckBot/1.0)',
          Accept: 'text/html,application/xhtml+xml',
          'Accept-Language': 'ko-KR,ko;q=0.9,en;q=0.8',
        },
      })
      const location = response.headers.get('location')
      if (response.status >= 300 && response.status < 400 && location) {
        current = new URL(location, current)
        if (current.protocol !== 'http:' && current.protocol !== 'https:') throw new Error('허용되지 않는 주소입니다.')
        continue
      }
      break
    }

    if (!response || !response.ok) {
      return NextResponse.json(
        { error: `페이지를 불러오지 못했습니다. (상태 코드 ${response?.status ?? '알 수 없음'})` },
        { status: 502 },
      )
    }

    const contentType = response.headers.get('content-type')
    if (contentType && !/html|xml/i.test(contentType)) {
      return NextResponse.json({ error: '웹 페이지(HTML) 형식의 링크만 분석할 수 있습니다.' }, { status: 415 })
    }

    const bytes = await readLimited(response)
    const html = decodeHtml(contentType, bytes)

    const { title, description, bodyText } = extractContent(html)
    if (!title && !description && !bodyText) {
      return NextResponse.json({ error: '페이지에서 분석할 글 내용을 찾지 못했습니다.' }, { status: 422 })
    }

    return NextResponse.json({
      url: current.toString(),
      hostname: current.hostname,
      title,
      description,
      text: [title, description, bodyText].filter(Boolean).join(' '),
    })
  } catch (error) {
    const message =
      error instanceof Error && error.message.includes('허용되지')
        ? error.message
        : '링크에 접속하지 못했습니다. 주소를 확인하거나 잠시 후 다시 시도해 주세요.'
    return NextResponse.json({ error: message }, { status: 502 })
  }
}
