'use client'

import Logo from './logo'
import Button from './ui/button'
import { FaCode, FaList } from 'react-icons/fa6'
import { FaHome } from 'react-icons/fa'
import { RiTelegram2Fill } from 'react-icons/ri'
import { TbBrandGithubFilled } from 'react-icons/tb'
import { usePathname } from 'next/navigation'
import { motion } from 'framer-motion'
import { useTransitionRouter } from 'next-transition-router'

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

const Header = () => {
    const router = useTransitionRouter()
    const pathname = usePathname()

    return (
        <>
            <motion.header
                className="sticky top-4 z-50 container mx-auto grid grid-cols-[auto_1fr_auto] items-center bg-background/35 border border-border backdrop-blur-2xl py-3 px-4 sm:py-4 sm:px-6 rounded-2xl shadow-lg shadow-black/10"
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
                    duration: 1
                }}
            >
                <div className="flex items-center gap-2">
                    <Logo size={32} />
                    <span className='text-xl font-medium'>Denver</span>
                </div>

                <nav className="hidden lg:flex gap-2 justify-center" aria-label="Основная навигация">
                    {
                        links.map((l) => {
                            const selected = pathname === l.href

                            return (
                                <Button
                                    variant="ghost"
                                    data-selected={selected}
                                    className="hover:bg-foreground/10 data-[selected=true]:text-background text-foreground"
                                    onClick={() => router.push(l.href)}
                                    key={l.href}
                                >
                                    <span className='relative z-10 flex items-center gap-2'>
                                        {l.icon}
                                        {l.label}
                                    </span>
                                    {
                                        selected && (
                                            <motion.span
                                                layoutId='desktop-nav-pill'
                                                className='absolute inset-0 rounded-[inherit] bg-foreground'
                                            />
                                        )
                                    }
                                </Button>
                            )
                        })
                    }
                </nav>

                <div className="col-start-3 flex gap-2 justify-self-end">
                    <Button
                        size='icon'
                        className='text-foreground'
                        variant='outline'
                        aria-label="GitHub"
                    >
                        <TbBrandGithubFilled />
                    </Button>
                    <Button
                        size='icon'
                        className='text-foreground'
                        variant='outline'
                        aria-label="Telegram"
                    >
                        <RiTelegram2Fill />
                    </Button>
                </div>
            </motion.header>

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
                    duration: 0.7
                }}
            >
                <div className="grid grid-cols-3 gap-1 bg-background/55 border border-border backdrop-blur-2xl p-1.5 rounded-2xl shadow-lg shadow-black/40">
                    {
                        links.map((l) => {
                            const selected = pathname === l.href

                            return (
                                <Button
                                    key={l.href}
                                    variant="ghost"
                                    data-selected={selected}
                                    onClick={() => router.push(l.href)}
                                    className="h-auto flex-col gap-1 py-2 px-2 hover:bg-foreground/10 data-[selected=true]:text-background text-muted"
                                >
                                    <span className="relative z-10 text-base">
                                        {l.icon}
                                    </span>
                                    <span className="relative z-10 text-[11px] leading-none font-medium">
                                        {l.label}
                                    </span>
                                    {
                                        selected && (
                                            <motion.span
                                                layoutId="mobile-nav-pill"
                                                className="absolute inset-0 rounded-[inherit] bg-foreground"
                                            />
                                        )
                                    }
                                </Button>
                            )
                        })
                    }
                </div>
            </motion.nav>
        </>
    )
}

export default Header
