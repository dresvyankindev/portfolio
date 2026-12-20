import { createHash } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'

const MAX_MESSAGE_LENGTH = 1000
const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024 // 4 MB (запас до лимита Vercel 4.5 MB)
const TELEGRAM_CAPTION_LIMIT = 1024
const RATE_LIMIT_SECONDS = 24 * 60 * 60
const RATE_LIMIT_MS = RATE_LIMIT_SECONDS * 1000
const COOKIE_NAME = 'anon_msg_last_sent'

const ALLOWED_FILE_TYPES: Record<string, string[]> = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
  'image/gif': ['.gif'],
  'application/pdf': ['.pdf'],
  'text/plain': ['.txt'],
}

const PHOTO_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

function getFileExtension(filename: string): string {
  const dotIndex = filename.lastIndexOf('.')
  if (dotIndex === -1) return ''
  return filename.slice(dotIndex).toLowerCase()
}

function isAllowedFile(file: File): boolean {
  const allowedExts = ALLOWED_FILE_TYPES[file.type]
  if (!allowedExts) return false
  const ext = getFileExtension(file.name)
  return allowedExts.includes(ext)
}

function sanitizeFilename(name: string): string {
  const base = name.split(/[\\/]/).pop() || 'file'
  return base.replace(/[^\p{L}\p{N}._-]/gu, '_').slice(0, 100) || 'file'
}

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

async function sendToTelegram(message: string, file: File | null): Promise<void> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN
  const chatId = process.env.TELEGRAM_CHAT_ID

  if (!botToken || !chatId) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Telegram credentials are not configured')
    }
    console.info('[anon-message][dev]', {
      message,
      file: file ? { name: file.name, type: file.type, size: file.size } : null,
    })
    return
  }

  const captionPrefix = 'Анонимное сообщение:\n\n'
  const text = message ? `${captionPrefix}${message}` : 'Анонимный файл с сайта'

  if (file) {
    const isPhoto = PHOTO_MIME_TYPES.has(file.type)
    const endpoint = isPhoto ? 'sendPhoto' : 'sendDocument'
    const fieldName = isPhoto ? 'photo' : 'document'

    const formData = new FormData()
    formData.append('chat_id', chatId)
    formData.append(
      fieldName,
      new Blob([await file.arrayBuffer()], { type: file.type }),
      sanitizeFilename(file.name)
    )
    if (text.length <= TELEGRAM_CAPTION_LIMIT) {
      formData.append('caption', text)
    }

    const res = await fetch(`https://api.telegram.org/bot${botToken}/${endpoint}`, {
      method: 'POST',
      body: formData,
      cache: 'no-store',
    })

    if (!res.ok) {
      throw new Error(`Telegram API error: ${res.status}`)
    }

    if (text.length > TELEGRAM_CAPTION_LIMIT) {
      const textRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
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
      if (!textRes.ok) {
        throw new Error(`Telegram API error: ${textRes.status}`)
      }
    }

    return
  }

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
  let rawMessage: unknown = ''
  let website: unknown = ''
  let file: File | null = null

  const contentType = request.headers.get('content-type') || ''

  if (contentType.includes('multipart/form-data')) {
    let formData: FormData
    try {
      formData = await request.formData()
    } catch {
      return NextResponse.json(
        { error: 'Некорректный формат формы.' },
        { status: 400 }
      )
    }

    rawMessage = formData.get('message') ?? ''
    website = formData.get('website') ?? ''

    const uploadedFiles = formData
      .getAll('file')
      .filter((entry): entry is File => entry instanceof File && entry.size > 0)

    if (uploadedFiles.length > 1) {
      return NextResponse.json(
        { error: 'Можно прикрепить только 1 файл.' },
        { status: 400 }
      )
    }

    if (uploadedFiles.length === 1) {
      file = uploadedFiles[0]
    }
  } else {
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

    const parsed = body as { message?: unknown; website?: unknown }
    rawMessage = parsed.message ?? ''
    website = parsed.website ?? ''
  }

  // Honeypot: молча отвечаем успехом ботам
  if (typeof website === 'string' && website.trim().length > 0) {
    return NextResponse.json({ ok: true })
  }

  if (typeof rawMessage !== 'string') {
    return NextResponse.json(
      { error: 'Некорректный текст сообщения.' },
      { status: 400 }
    )
  }

  const message = rawMessage.trim()
  if (message.length === 0 && !file) {
    return NextResponse.json(
      { error: 'Введите сообщение или прикрепите файл.' },
      { status: 400 }
    )
  }

  if (message.length > MAX_MESSAGE_LENGTH) {
    return NextResponse.json(
      { error: `Максимум ${MAX_MESSAGE_LENGTH} символов.` },
      { status: 400 }
    )
  }

  if (file) {
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: 'Файл слишком большой. Максимум 4 МБ.' },
        { status: 400 }
      )
    }

    if (!isAllowedFile(file)) {
      return NextResponse.json(
        { error: 'Допустимы только JPG, PNG, WebP, GIF, PDF и TXT.' },
        { status: 400 }
      )
    }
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
    await sendToTelegram(message, file)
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
