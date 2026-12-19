'use client'

import { useState } from 'react'
import Logo from './logo'
import Button from './ui/button'
import { FaCode, FaList } from 'react-icons/fa6'
import { FaHome } from 'react-icons/fa'
import { RiTelegram2Fill } from 'react-icons/ri'
import { TbBrandGithubFilled } from 'react-icons/tb'
import { usePathname } from 'next/navigation'
import { motion, useMotionValueEvent, useScroll } from 'framer-motion'
import { useTransitionRouter } from 'next-transition-router'
import { cn } from '@/lib/cn'

const links = [
    {
        icon: <FaHome />,
        label: 'Главная',
        href: '/'
    },
    {
        icon: <FaCode />,
        label: 'Проекты',
        href: '/projects'
    },
    {
        icon: <FaList />,
        label: 'Тир лист',
        href: '/tier-list'
    },
]

const socials = [
    {
        icon: <TbBrandGithubFilled className="text-lg" />,
        label: 'GitHub',
        href: 'https://github.com',
    },
    {
        icon: <RiTelegram2Fill className="text-lg" />,
        label: 'Telegram',
        href: 'https://t.me',
    },
]

const pillTransition = {
    type: 'spring' as const,
    stiffness: 420,
    damping: 34,
}

const Header = () => {
    const router = useTransitionRouter()
    const pathname = usePathname()
    const { scrollY } = useScroll()
    const [scrolled, setScrolled] = useState(false)

    useMotionValueEvent(scrollY, 'change', (latest) => {
        setScrolled(latest > 24)
    })

    return (
        <>
            {/* Мягкое верхнее затемнение на мобильных */}
            <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-x-0 top-0 z-40 h-24 bg-linear-to-b from-background/50 to-transparent lg:hidden"
            />

            <motion.header
                className={cn(
                    'sticky top-4 z-50 container mx-auto grid grid-cols-[auto_1fr_auto] items-center overflow-visible rounded-2xl border backdrop-blur-2xl transition-[background-color,border-color,padding,box-shadow] duration-300',
                    'shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]',
                    scrolled
                        ? 'bg-surface/75 border-border-strong/80 py-2.5 px-4 sm:py-3 sm:px-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1),0_12px_32px_-8px_rgba(0,0,0,0.6)]'
                        : 'bg-surface/45 border-border/80 py-3 px-4 sm:py-3.5 sm:px-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.07),0_8px_24px_-8px_rgba(0,0,0,0.35)]'
                )}
                initial={{
                    y: -20,
                    opacity: 0,
                }}
                animate={{
                    y: 0,
                    opacity: 1,
                }}
                transition={{
                    ease: 'circOut',
                    duration: 0.7,
                }}
            >
                {/* Верхний блик в цветах бренда */}
                <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-6 top-0 h-px bg-linear-to-r from-transparent via-brand-first/45 to-transparent"
                />

                {/* Логотип */}
                <button
                    type="button"
                    onClick={() => router.push('/')}
                    className="group flex items-center gap-2.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-first/60 rounded-xl"
                >
                    <span className="transition-transform duration-300 group-hover:scale-105 group-active:scale-95">
                        <Logo size={32} />
                    </span>
                    <span className="font-display text-base sm:text-lg font-bold tracking-tight text-foreground transition-colors duration-200 group-hover:text-brand-first">
                        Denver
                    </span>
                </button>

                {/* Десктопная навигация внутри трека */}
                <nav
                    aria-label="Основная навигация"
                    className="relative hidden lg:flex items-center gap-1 justify-self-center overflow-visible rounded-2xl border border-border/70 bg-background/45 p-1 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]"
                >
                    {links.map((l) => {
                        const selected = pathname === l.href

                        return (
                            <div key={l.href} className="relative">
                                {selected && (
                                    <motion.span
                                        layoutId="desktop-nav-pill"
                                        transition={pillTransition}
                                        className="pointer-events-none absolute inset-0 z-0 rounded-xl border border-brand-first/35 bg-brand-subtle shadow-[0_0_18px_-6px_rgba(0,255,225,0.45)]"
                                    />
                                )}
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    data-selected={selected}
                                    onClick={() => router.push(l.href)}
                                    className={cn(
                                        'relative z-10 h-9 px-4 text-sm font-medium transition-colors duration-200',
                                        selected
                                            ? 'text-brand-first hover:bg-transparent hover:text-brand-first'
                                            : 'text-muted hover:bg-foreground/5 hover:text-foreground'
                                    )}
                                >
                                    <span className="flex items-center gap-2">
                                        {l.icon}
                                        {l.label}
                                    </span>
                                </Button>
                            </div>
                        )
                    })}
                </nav>

                {/* Соцсети (обычные внешние ссылки без transition-router) */}
                <div className="col-start-3 flex items-center gap-2 justify-self-end">
                    {socials.map((s) => (
                        <a
                            key={s.label}
                            href={s.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={s.label}
                            className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-border-strong bg-background/35 text-muted transition-all duration-200 hover:border-brand-first/50 hover:bg-brand-subtle/50 hover:text-brand-first hover:shadow-[0_0_16px_-4px_rgba(0,255,225,0.35)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-first/60"
                        >
                            {s.icon}
                        </a>
                    ))}
                </div>
            </motion.header>

            {/* Мягкое нижнее затемнение на мобильных */}
            <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-x-0 bottom-0 z-40 h-28 bg-linear-to-t from-background/50 to-transparent lg:hidden"
            />

            {/* Мобильный Bottom Bar */}
            <motion.nav
                aria-label="Мобильная навигация"
                className="fixed bottom-4 inset-x-4 z-50 mx-auto max-w-md lg:hidden"
                initial={{
                    y: 24,
                    opacity: 0,
                }}
                animate={{
                    y: 0,
                    opacity: 1,
                }}
                transition={{
                    ease: 'circOut',
                    duration: 0.7,
                }}
            >
                <div className="relative grid grid-cols-3 gap-1 overflow-visible rounded-2xl border border-border-strong/70 bg-surface/65 p-1.5 backdrop-blur-2xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_12px_32px_-4px_rgba(0,0,0,0.65)]">
                    <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-6 top-0 h-px bg-linear-to-r from-transparent via-brand-first/40 to-transparent"
                    />
                    {links.map((l) => {
                        const selected = pathname === l.href

                        return (
                            <div key={l.href} className="relative">
                                {selected && (
                                    <motion.span
                                        layoutId="mobile-nav-pill"
                                        transition={pillTransition}
                                        className="pointer-events-none absolute inset-0 z-0 rounded-xl border border-brand-first/35 bg-brand-subtle shadow-[0_0_18px_-6px_rgba(0,255,225,0.45)]"
                                    />
                                )}
                                <Button
                                    variant="ghost"
                                    data-selected={selected}
                                    onClick={() => router.push(l.href)}
                                    className={cn(
                                        'relative z-10 w-full h-auto flex-col gap-1 py-2 px-2 transition-colors duration-200',
                                        selected
                                            ? 'text-brand-first hover:bg-transparent hover:text-brand-first'
                                            : 'text-muted hover:bg-foreground/5 hover:text-foreground'
                                    )}
                                >
                                    <span className="text-base">{l.icon}</span>
                                    <span className="text-[11px] leading-none font-medium">
                                        {l.label}
                                    </span>
                                </Button>
                            </div>
                        )
                    })}
                </div>
            </motion.nav>
        </>
    )
}

export default Header
