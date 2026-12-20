'use client'

import React, { useEffect, useRef, useState } from 'react'
import {
  RiAttachment2,
  RiCheckLine,
  RiCloseLine,
  RiFileTextLine,
  RiImageLine,
  RiSendPlane2Fill,
} from 'react-icons/ri'
import Button from './ui/button'
import { Textarea } from './ui/input'
import { cn } from '@/lib/cn'

const MAX_LENGTH = 1000
const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024 // 4 MB
const STORAGE_KEY = 'anon_msg_next_allowed_at'

const ALLOWED_FILE_TYPES: Record<string, string[]> = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
  'image/gif': ['.gif'],
  'application/pdf': ['.pdf'],
  'text/plain': ['.txt'],
}

const ACCEPT_ATTR =
  '.jpg,.jpeg,.png,.webp,.gif,.pdf,.txt,image/jpeg,image/png,image/webp,image/gif,application/pdf,text/plain'

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} Б`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} КБ`
  return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`
}

function isAllowedFile(file: File): boolean {
  const allowedExts = ALLOWED_FILE_TYPES[file.type]
  if (!allowedExts) return false
  const dotIndex = file.name.lastIndexOf('.')
  if (dotIndex === -1) return false
  return allowedExts.includes(file.name.slice(dotIndex).toLowerCase())
}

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
  const [file, setFile] = useState<File | null>(null)
  const [website, setWebsite] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [feedback, setFeedback] = useState('')
  const [nextAllowedAt, setNextAllowedAt] = useState<number | null>(null)
  const [now, setNow] = useState<number | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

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
    !isSubmitting &&
    !isCoolingDown &&
    message.length <= MAX_LENGTH &&
    (message.trim().length > 0 || file !== null)

  const clearFile = () => {
    setFile(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0]
    if (!selected) return

    if (selected.size === 0) {
      setStatus('error')
      setFeedback('Файл пустой.')
      clearFile()
      return
    }

    if (selected.size > MAX_FILE_SIZE_BYTES) {
      setStatus('error')
      setFeedback('Файл слишком большой. Максимум 4 МБ.')
      clearFile()
      return
    }

    if (!isAllowedFile(selected)) {
      setStatus('error')
      setFeedback('Допустимы только JPG, PNG, WebP, GIF, PDF и TXT.')
      clearFile()
      return
    }

    setFile(selected)
    if (status === 'error') {
      setStatus('idle')
      setFeedback('')
    }
  }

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
      const formData = new FormData()
      formData.append('message', message.trim())
      formData.append('website', website)
      if (file) {
        formData.append('file', file)
      }

      const res = await fetch('/api/messages', {
        method: 'POST',
        body: formData,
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
      clearFile()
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

      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPT_ATTR}
        onChange={handleFileChange}
        disabled={isSubmitting || isCoolingDown}
        className="hidden"
        aria-label="Прикрепить файл"
      />

      {file && (
        <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-elevated/80 px-3 py-2 text-xs">
          <div className="flex min-w-0 items-center gap-2">
            {file.type.startsWith('image/') ? (
              <RiImageLine className="size-4 shrink-0 text-brand-first" />
            ) : (
              <RiFileTextLine className="size-4 shrink-0 text-brand-second" />
            )}
            <span className="truncate text-foreground">{file.name}</span>
            <span className="shrink-0 font-mono text-subtle">
              {formatFileSize(file.size)}
            </span>
          </div>
          <button
            type="button"
            onClick={clearFile}
            disabled={isSubmitting}
            aria-label="Убрать файл"
            className="shrink-0 rounded-md p-1 text-muted transition-colors hover:bg-foreground/10 hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
          >
            <RiCloseLine className="size-4" />
          </button>
        </div>
      )}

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

        <div className="flex w-full items-center gap-2 sm:w-auto">
          <Button
            type="button"
            variant="secondary"
            size="icon"
            disabled={isSubmitting || isCoolingDown}
            onClick={() => fileInputRef.current?.click()}
            title="Прикрепить файл (до 4 МБ: JPG, PNG, WebP, GIF, PDF, TXT)"
            aria-label="Прикрепить файл"
            className="shrink-0"
          >
            <RiAttachment2 className="size-4" />
          </Button>
          <Button
            type="submit"
            size="md"
            isLoading={isSubmitting}
            disabled={!canSubmit}
            rightIcon={!isSubmitting ? <RiSendPlane2Fill className="size-4" /> : undefined}
            className="flex-1 sm:flex-none sm:w-auto shrink-0 bg-foreground text-background hover:bg-foreground/90"
          >
            {isSubmitting ? 'Отправка...' : 'Отправить'}
          </Button>
        </div>
      </div>
    </form>
  )
}

export default AnonymousMessage
