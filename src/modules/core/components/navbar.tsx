'use client'

import { Menu } from 'lucide-react'
import Image from 'next/image'

import { useSidebar } from './ui/sidebar'

export const Navbar = () => {
  const { toggleSidebar } = useSidebar()

  return (
    <header className="sticky top-0 left-0 z-10 block w-full self-start bg-white px-5 py-4 shadow-md md:hidden">
      <nav className="flex items-center justify-between">
        <Image
          src={'/images/logo.svg'}
          alt="Horizon Logo"
          width={30}
          height={30}
        />

        <button
          onClick={() => toggleSidebar()}
          className="cursor-pointer"
        >
          <Menu />
        </button>
      </nav>
    </header>
  )
}
