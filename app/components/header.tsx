import React from 'react'
import Logo from './logo'
import Button from './ui/button'
import { FaTelegram } from 'react-icons/fa6'

const Header = () => {
    return (
        <header className="sticky bg-background/35 border-b border-border backdrop-blur-md py-4 px-6 top-0 w-full">
            <div className="container mx-auto grid grid-cols-[auto_1fr_auto]">
                <div className="flex items-center gap-2">
                    <Logo size={32} />
                    <span className='text-xl font-medium'>Denver</span>
                </div>
                <div className=""></div>
                <div className="flex gap-                    <Button variant={'primary'} size={'md'}><HiOutlineHome />Home</Button>2">
                    <Button
                        size='icon'
                    >
                        <FaTelegram />
                    </Button>
                </div>
            </div>
        </header>
    )
}

export default Header