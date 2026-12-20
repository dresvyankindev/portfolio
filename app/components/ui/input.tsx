'use client'

import React from 'react'
import { cn } from '@/lib/cn'

export type InputSize = 'sm' | 'md' | 'lg'

export interface InputProps
  extends Omit<React.ComponentProps<'input'>, 'size'> {
  inputSize?: InputSize
  error?: boolean
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
}

export interface TextareaProps extends React.ComponentProps<'textarea'> {
  error?: boolean
}

const fieldBaseStyles =
  'w-full rounded-xl bg-surface/90 text-foreground placeholder:text-subtle border border-border transition-colors duration-200 focus-visible:outline-none focus-visible:border-brand-first/70 focus-visible:ring-2 focus-visible:ring-brand-first/25 disabled:cursor-not-allowed disabled:opacity-50'

const sizeStyles: Record<InputSize, string> = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-4 text-base',
  lg: 'h-12 px-4 text-base sm:text-lg',
}

export function Input({
  inputSize = 'md',
  error = false,
  leftIcon,
  rightIcon,
  className,
  ...props
}: InputProps) {
  if (leftIcon || rightIcon) {
    return (
      <div className="relative flex w-full items-center">
        {leftIcon && (
          <span className="pointer-events-none absolute left-3.5 flex items-center text-muted">
            {leftIcon}
          </span>
        )}
        <input
          className={cn(
            fieldBaseStyles,
            sizeStyles[inputSize],
            leftIcon && 'pl-10',
            rightIcon && 'pr-10',
            error &&
              'border-danger/70 focus-visible:border-danger focus-visible:ring-danger/25',
            className
          )}
          {...props}
        />
        {rightIcon && (
          <span className="absolute right-3.5 flex items-center text-muted">
            {rightIcon}
          </span>
        )}
      </div>
    )
  }

  return (
    <input
      className={cn(
        fieldBaseStyles,
        sizeStyles[inputSize],
        error &&
          'border-danger/70 focus-visible:border-danger focus-visible:ring-danger/25',
        className
      )}
      {...props}
    />
  )
}

export function Textarea({
  error = false,
  className,
  ...props
}: TextareaProps) {
  return (
    <textarea
      className={cn(
        fieldBaseStyles,
        'min-h-24 resize-none px-4 py-3 text-base leading-relaxed',
        error &&
          'border-danger/70 focus-visible:border-danger focus-visible:ring-danger/25',
        className
      )}
      {...props}
    />
  )
}

export default Input
