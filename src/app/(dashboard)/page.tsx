import { Suspense } from 'react'

import { HomePanel } from '@/modules/core/components/home-panel'
import { HomePanelSkeleton } from '@/modules/core/components/home-panel-skeleton'

const HomePage = async () => {
  return (
    <Suspense fallback={<HomePanelSkeleton />}>
      <HomePanel />
    </Suspense>
  )
}

export default HomePage
