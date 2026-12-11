import Image from 'next/image'

import { Toaster } from '@/modules/core/components/ui/sonner'

const AuthLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <section className="flex min-h-dvh w-full">
      <div className="grid flex-1/2 place-items-center bg-white">{children}</div>
      <div className="hidden max-h-dvh flex-1/2 bg-blue-100/40 md:sticky md:top-0 md:right-0 md:items-center md:justify-end lg:grid">
        <Image
          src={'/images/auth-image.svg'}
          height={550}
          width={500}
          alt="Preview Horizon App"
          className="w-full md:h-[450px] lg:h-[550px]"
        />
      </div>

      <Toaster
        richColors
        position="bottom-center"
      />
    </section>
  )
}

export default AuthLayout
