import { Heading } from '@/modules/core/components/heading'
import { RightSidebarSkeleton } from '@/modules/core/components/right-sidebar-skeleton'
import { Skeleton } from '@/modules/core/components/ui/skeleton'
import { TransactionTableSkeleton } from '@/modules/transactions/components/transaction-table/transaction-table-skeleton'

export function HomePanelSkeleton() {
  return (
    <div className="flex h-full w-full">
      {/* Left Section */}
      <div className="mr-5 min-w-0 flex-1 space-y-6 px-5 pt-5">
        <div>
          <Heading
            type="greeting"
            title="Welcome"
            subtitle="Access and manage your account and transactions efficiently"
            name={``}
          />
        </div>

        <div className="flex w-full rounded-xl p-4 shadow">
          {/* Pie Chart */}
          <Skeleton className="mr-5 h-28 w-28 rounded-full" />
          <div className="flex flex-col justify-between gap-y-2">
            <Skeleton className="mb-5 h-4 w-40" /> {/* Bank Accounts */}
            <div className="space-y-2">
              <Skeleton className="h-4 w-48" /> {/* Total Balance */}
              <Skeleton className="h-8 w-48" /> {/* Total Balance */}
            </div>
          </div>
        </div>

        <section
          className="pt-2"
          aria-busy="true"
          aria-label="Loading recent transactions"
        >
          <h2 className="mb-4 text-2xl font-bold">Recent Transactions</h2>
          <div
            className="mb-6 flex gap-6 px-6 py-4"
            aria-hidden="true"
          >
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 w-24" />
          </div>
          <div className="overflow-x-auto">
            <div className="min-w-[720px]">
              <TransactionTableSkeleton rows={10} />
            </div>
          </div>
        </section>
      </div>

      {/* Right Section */}
      <RightSidebarSkeleton />
    </div>
  )
}
