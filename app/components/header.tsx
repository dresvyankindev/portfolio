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
import { useState } from 'react'
import { BiMenu } from 'react-icons/bi'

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
    const [showMobileMenu, setShowMobileMenu] = useState(false)

    return (
        <motion.header
            className="sticky container mx-auto grid grid-cols-[auto_1fr_auto] bg-background/35 border border-border backdrop-blur-2xl py-4 px-6 top-4 rounded-3xl"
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
            <div className="flex gap-2 justify-center">
                {
                    links.map((l, i) => {
                        const selected = pathname === l.href

                        return (
                            <Button
                                data-selected={selected}
                                className={`bg-transparent max-lg:hidden hover:bg-foreground/10 data-[selected=true]:text-background text-foreground`}
                                onClick={() => router.push(l.href)}
                                key={i}
                            >
                                <span className='flex items-center gap-2 z-10'>
                                    {l.icon}
                                    {l.label}
                                </span>
                                {
                                    selected && (
                                        <motion.span
                                            layoutId='blank'
                                            className='absolute inset-0 bg-foreground'
                                        />
                                    )
                                }
                            </Button>
                        )
                    })
                }
            </div>
            <div className="flex gap-2">
                <Button
                    size='icon'
                    className='text-foreground'
                    variant='outline'
                >
                    <TbBrandGithubFilled />
                </Button>
                <Button
                    size='icon'
                    className='text-foreground'
                    variant='outline'
                >
                    <RiTelegram2Fill />
                </Button>
            </div>
        </motion.header>
    )
}

export default Header