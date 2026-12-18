'use client'

import React from 'react'
import { cn } from '@/lib/cn'
import { Ripple, useRipple } from './ripple'

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost'
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon'

export interface ButtonProps extends React.ComponentProps<'button'> {
  variant?: ButtonVariant
  size?: ButtonSize
  isLoading?: boolean
  fullWidth?: boolean
  disableRipple?: boolean
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
}

const baseStyles =
  'relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl font-medium select-none cursor-pointer transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-first/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]'

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-linear-to-r from-brand-first to-brand-second text-background font-semibold shadow-sm shadow-brand-second/20 hover:brightness-110',
  secondary:
    'bg-surface-elevated text-foreground border border-border hover:border-border-strong hover:bg-surface-elevated/80',
  outline:
    'bg-transparent text-foreground border border-border-strong hover:border-brand-first/60 hover:bg-brand-subtle/40 hover:text-brand-first',
  ghost:
    'bg-transparent text-muted hover:bg-surface-elevated/70 hover:text-foreground',
}

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-6 text-base',
  icon: 'h-10 w-10 p-0',
}

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  fullWidth = false,
  disableRipple = false,
  leftIcon,
  rightIcon,
  disabled,
  type = 'button',
  className,
  children,
  onPointerDown,
  onPointerUp,
  onPointerLeave,
  onPointerCancel,
  ...props
}: ButtonProps) {
  const { ripples, onPointerDown: triggerRipple, onRelease } = useRipple()
  const isDisabled = disabled || isLoading

  const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!disableRipple && !isDisabled) {
      triggerRipple(event)
    }
    onPointerDown?.(event)
  }

  const handlePointerUp = (event: React.PointerEvent<HTMLButtonElement>) => {
    onRelease()
    onPointerUp?.(event)
  }

  const handlePointerLeave = (event: React.PointerEvent<HTMLButtonElement>) => {
    onRelease()
    onPointerLeave?.(event)
  }

  const handlePointerCancel = (event: React.PointerEvent<HTMLButtonElement>) => {
    onRelease()
    onPointerCancel?.(event)
  }

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={handlePointerCancel}
      className={cn(
        baseStyles,
        variantStyles[variant],
        sizeStyles[size],
        fullWidth && 'w-full',
        className
      )}
      {...props}
    >
      {leftIcon}
      {children}
      {rightIcon}
      {!disableRipple && <Ripple ripples={ripples} />}
    </button>
  )
}

export default Button
