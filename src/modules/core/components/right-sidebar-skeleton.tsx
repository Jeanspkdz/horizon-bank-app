import { Plus } from 'lucide-react'

import { Button } from '@/modules/core/components/ui/button'
import { Skeleton } from '@/modules/core/components/ui/skeleton'

export const RightSidebarSkeleton = () => {
  return (
    <aside className="hidden border-l border-l-slate-400/30 xl:flex xl:h-full xl:w-[355px] xl:flex-col">
      {/* Header gradient background */}
      <Skeleton className="h-32" />

      <div className="p-5">
        {/* Avatar */}
        <Skeleton className="-mt-14 mb-4 h-24 w-24 rounded-full border-[10px] border-white shadow-md" />

        {/* User info */}
        <div>
          <Skeleton className="mb-2 h-8 w-32" /> {/* Username */}
          <Skeleton className="h-4 w-40" /> {/* Email */}
        </div>

        {/* My Banks section */}
        <div className="mt-16">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">My Banks</h2>

            <Button
              variant={'ghost'}
              className="cursor-pointer text-slate-600"
              disabled
            >
              <Plus />
              Add Bank
            </Button>
          </div>

          {/* Credit Cards */}
          <div className="relative mt-6 h-full">
            {/* Front card */}
            <div className="relative z-20 w-11/12">
              <Skeleton className="h-48 w-full rounded-2xl" />
            </div>

            {/* Back card */}
            <div className="absolute top-[15%] left-[10%] z-10 w-11/12">
              <Skeleton className="h-48 w-full rounded-2xl" />
            </div>
          </div>
        </div>
      </div>
    </aside>
  )
}
