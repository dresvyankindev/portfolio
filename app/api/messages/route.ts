import { createHash } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'

const MAX_MESSAGE_LENGTH = 1000
const RATE_LIMIT_SECONDS = 24 * 60 * 60
const RATE_LIMIT_MS = RATE_LIMIT_SECONDS * 1000
const COOKIE_NAME = 'anon_msg_last_sent'

const globalForRateLimit = globalThis as typeof globalThis & {
  __anonMsgRateLimit?: Map<string, number>
}

function getMemoryStore(): Map<string, number> {
  if (!globalForRateLimit.__anonMsgRateLimit) {
    globalForRateLimit.__anonMsgRateLimit = new Map<string, number>()
  }
  return globalForRateLimit.__anonMsgRateLimit
}

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim()
    if (first) return first
  }

  const realIp = request.headers.get('x-real-ip')?.trim()
  if (realIp) return realIp

  return 'unknown'
}

function hashKey(value: string): string {
  const salt = process.env.RATE_LIMIT_SALT || 'portfolio-anon-msg'
  return createHash('sha256').update(`${salt}:${value}`).digest('hex').slice(0, 32)
}

async function checkAndSetRateLimit(
  ipHash: string
): Promise<{ allowed: boolean; nextAllowedAt?: number }> {
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL?.replace(/\/$/, '')
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN
  const redisKey = `anon-msg:${ipHash}`
  const now = Date.now()

  if (upstashUrl && upstashToken) {
    const setRes = await fetch(
      `${upstashUrl}/set/${encodeURIComponent(redisKey)}/${now}/EX/${RATE_LIMIT_SECONDS}/NX`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${upstashToken}`,
        },
        cache: 'no-store',
      }
    )

    if (!setRes.ok) {
      throw new Error(`Upstash SET failed with status ${setRes.status}`)
    }

    const setData = (await setRes.json()) as { result: string | null }
    if (setData.result === 'OK') {
      return { allowed: true }
    }

    const ttlRes = await fetch(
      `${upstashUrl}/ttl/${encodeURIComponent(redisKey)}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${upstashToken}`,
        },
        cache: 'no-store',
      }
    )

    if (ttlRes.ok) {
      const ttlData = (await ttlRes.json()) as { result: number }
      if (typeof ttlData.result === 'number' && ttlData.result > 0) {
        return {
          allowed: false,
          nextAllowedAt: now + ttlData.result * 1000,
        }
      }
    }

    return { allowed: false, nextAllowedAt: now + RATE_LIMIT_MS }
  }

  const store = getMemoryStore()
  const lastSent = store.get(ipHash)

  if (lastSent && now - lastSent < RATE_LIMIT_MS) {
    return {
      allowed: false,
      nextAllowedAt: lastSent + RATE_LIMIT_MS,
    }
  }

  store.set(ipHash, now)
  return { allowed: true }
}

async function releaseRateLimit(ipHash: string): Promise<void> {
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL?.replace(/\/$/, '')
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN

  if (upstashUrl && upstashToken) {
    const redisKey = `anon-msg:${ipHash}`
    await fetch(`${upstashUrl}/del/${encodeURIComponent(redisKey)}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${upstashToken}`,
      },
      cache: 'no-store',
    }).catch(() => undefined)
    return
  }

  getMemoryStore().delete(ipHash)
}

async function sendToTelegram(message: string): Promise<void> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN
  const chatId = process.env.TELEGRAM_CHAT_ID

  if (!botToken || !chatId) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Telegram credentials are not configured')
    }
    console.info('[anon-message][dev]', message)
    return
  }

  const text = `Новое анонимное сообщение с сайта:\n\n${message}`

  const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      disable_web_page_preview: true,
    }),
    cache: 'no-store',
  })

  if (!res.ok) {
    throw new Error(`Telegram API error: ${res.status}`)
  }
}

export async function POST(request: NextRequest) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { error: 'Некорректный формат запроса.' },
      { status: 400 }
    )
  }

  if (!body || typeof body !== 'object') {
    return NextResponse.json(
      { error: 'Некорректные данные.' },
      { status: 400 }
    )
  }

  const { message: rawMessage, website } = body as {
    message?: unknown
    website?: unknown
  }

  // Honeypot: молча отвечаем успехом ботам
  if (typeof website === 'string' && website.trim().length > 0) {
    return NextResponse.json({ ok: true })
  }

  if (typeof rawMessage !== 'string') {
    return NextResponse.json(
      { error: 'Введите текст сообщения.' },
      { status: 400 }
    )
  }

  const message = rawMessage.trim()
  if (message.length === 0) {
    return NextResponse.json(
      { error: 'Сообщение не может быть пустым.' },
      { status: 400 }
    )
  }

  if (message.length > MAX_MESSAGE_LENGTH) {
    return NextResponse.json(
      { error: `Максимум ${MAX_MESSAGE_LENGTH} символов.` },
      { status: 400 }
    )
  }

  // Дополнительная проверка по cookie (1 сообщение в 24 часа)
  const now = Date.now()
  const cookieValue = request.cookies.get(COOKIE_NAME)?.value
  if (cookieValue) {
    const cookieTimestamp = Number(cookieValue)
    if (Number.isFinite(cookieTimestamp) && now - cookieTimestamp < RATE_LIMIT_MS) {
      return NextResponse.json(
        {
          error: 'Вы уже отправляли сообщение сегодня. Попробуйте завтра.',
          nextAllowedAt: cookieTimestamp + RATE_LIMIT_MS,
        },
        { status: 429 }
      )
    }
  }

  const ipHash = hashKey(getClientIp(request))

  let limitResult: { allowed: boolean; nextAllowedAt?: number }
  try {
    limitResult = await checkAndSetRateLimit(ipHash)
  } catch (err) {
    console.error('[anon-message] rate limit check failed:', err)
    return NextResponse.json(
      { error: 'Не удалось проверить лимит отправки. Попробуйте позже.' },
      { status: 503 }
    )
  }

  if (!limitResult.allowed) {
    return NextResponse.json(
      {
        error: 'Вы уже отправляли сообщение сегодня. Попробуйте завтра.',
        nextAllowedAt: limitResult.nextAllowedAt ?? now + RATE_LIMIT_MS,
      },
      { status: 429 }
    )
  }

  try {
    await sendToTelegram(message)
  } catch (err) {
    await releaseRateLimit(ipHash)
    console.error('[anon-message] delivery failed:', err)
    return NextResponse.json(
      { error: 'Не удалось отправить сообщение. Попробуйте позже.' },
      { status: 502 }
    )
  }

  const nextAllowedAt = now + RATE_LIMIT_MS
  const response = NextResponse.json({
    ok: true,
    nextAllowedAt,
  })

  response.cookies.set(COOKIE_NAME, String(now), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: RATE_LIMIT_SECONDS,
    path: '/',
  })

  return response
}
