'use client'

import React, { useEffect, useState } from 'react'
import { RiSendPlane2Fill, RiCheckLine } from 'react-icons/ri'
import Button from './ui/button'
import { Textarea } from './ui/input'
import { cn } from '@/lib/cn'

const MAX_LENGTH = 1000
const STORAGE_KEY = 'anon_msg_next_allowed_at'

function formatRemaining(nextAllowedAt: number, now: number): string {
  const diffMs = nextAllowedAt - now
  if (diffMs <= 0) return ''

  const totalMinutes = Math.ceil(diffMs / (60 * 1000))
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60

  if (hours > 0) {
    return `${hours} ч ${minutes} мин`
  }
  return `${minutes} мин`
}

export function AnonymousMessage({ className }: { className?: string }) {
  const [message, setMessage] = useState('')
  const [website, setWebsite] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [feedback, setFeedback] = useState('')
  const [nextAllowedAt, setNextAllowedAt] = useState<number | null>(null)
  const [now, setNow] = useState<number | null>(null)

  useEffect(() => {
    const syncCooldown = () => {
      const current = Date.now()
      setNow(current)
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY)
        if (!saved) return
        const timestamp = Number(saved)
        if (Number.isFinite(timestamp) && timestamp > current) {
          setNextAllowedAt(timestamp)
        } else {
          window.localStorage.removeItem(STORAGE_KEY)
          setNextAllowedAt(null)
        }
      } catch {
        // ignore storage errors
      }
    }

    const initialTimer = window.setTimeout(syncCooldown, 0)
    const interval = window.setInterval(syncCooldown, 60_000)

    return () => {
      window.clearTimeout(initialTimer)
      window.clearInterval(interval)
    }
  }, [])

  const isCoolingDown =
    nextAllowedAt !== null && now !== null && nextAllowedAt > now
  const remainingLength = MAX_LENGTH - message.length
  const isNearLimit = remainingLength <= 100
  const canSubmit =
    !isSubmitting && !isCoolingDown && message.trim().length > 0 && message.length <= MAX_LENGTH

  const saveCooldown = (timestamp: number) => {
    setNow(Date.now())
    setNextAllowedAt(timestamp)
    try {
      window.localStorage.setItem(STORAGE_KEY, String(timestamp))
    } catch {
      // ignore storage errors
    }
  }

  const submitMessage = async () => {
    if (!canSubmit) return

    setIsSubmitting(true)
    setStatus('idle')
    setFeedback('')

    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: message.trim(),
          website,
        }),
      })

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean
        error?: string
        nextAllowedAt?: number
      }

      if (!res.ok) {
        if (res.status === 429 && typeof data.nextAllowedAt === 'number') {
          saveCooldown(data.nextAllowedAt)
        }
        setStatus('error')
        setFeedback(data.error || 'Не удалось отправить сообщение.')
        return
      }

      setMessage('')
      setStatus('success')
      setFeedback('Сообщение отправлено анонимно.')
      if (typeof data.nextAllowedAt === 'number') {
        saveCooldown(data.nextAllowedAt)
      }
    } catch {
      setStatus('error')
      setFeedback('Ошибка сети. Проверьте подключение и попробуйте снова.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void submitMessage()
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault()
      void submitMessage()
    }
  }

  const remainingText =
    isCoolingDown && nextAllowedAt !== null && now !== null
      ? formatRemaining(nextAllowedAt, now)
      : ''

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        'w-full rounded-2xl border border-border bg-surface/80 p-4 sm:p-5 backdrop-blur-md',
        className
      )}
    >
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <label
          htmlFor="anonymous-message-input"
          className="text-sm sm:text-base font-medium text-foreground"
        >
          Анонимное сообщение
        </label>
      </div>

      {/* Honeypot field for bots */}
      <input
        type="text"
        name="website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
      />

      <Textarea
        id="anonymous-message-input"
        value={message}
        onChange={(e) => {
          setMessage(e.target.value)
          if (status === 'error') {
            setStatus('idle')
            setFeedback('')
          }
        }}
        onKeyDown={handleKeyDown}
        maxLength={MAX_LENGTH}
        rows={3}
        disabled={isSubmitting || isCoolingDown}
        error={status === 'error'}
        placeholder={
          isCoolingDown
            ? 'Лимит исчерпан, попробуйте позже.'
            : 'Анонимное сообщение'
        }
        className="min-h-24 sm:min-h-28 text-sm sm:text-base"
      />

      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <span
            className={cn(
              'font-mono text-xs tabular-nums transition-colors',
              isNearLimit ? 'text-warning' : 'text-subtle'
            )}
          >
            {message.length} / {MAX_LENGTH}
          </span>
          {status === 'success' && (
            <span className="inline-flex items-center gap-1 text-xs text-success">
              <RiCheckLine className="size-4 shrink-0" />
              {feedback}
            </span>
          )}
          {status === 'error' && feedback && (
            <span className="text-xs text-danger">{feedback}</span>
          )}
          {status !== 'error' && isCoolingDown && remainingText && (
            <span className="text-xs text-muted">
              Подождите {remainingText}
            </span>
          )}
        </div>

        <Button
          type="submit"
          size="md"
          isLoading={isSubmitting}
          disabled={!canSubmit}
          rightIcon={!isSubmitting ? <RiSendPlane2Fill className="size-4" /> : undefined}
          className="w-full sm:w-auto shrink-0 bg-foreground text-background hover:bg-foreground/90"
        >
          {isSubmitting ? 'Отправка...' : 'Отправить'}
        </Button>
      </div>
    </form>
  )
}

export default AnonymousMessage
