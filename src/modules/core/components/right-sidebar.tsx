import { getUserInitials } from '@/modules/auth/lib/util'
import { BankAccount } from '@/modules/bankAccounts/types'
import { AddBankButton } from '@/modules/bankConnection/components/add-bank-button'
import { Avatar, AvatarFallback, AvatarImage } from '@/modules/core/components/ui/avatar'
import type { CategorySummary } from '@/modules/transactions/lib/category-summary'

import { CategoryCountBar } from './category-count-bar'
import { CreditCard } from './credit-card'

interface RightSidebarProps {
  username: string
  email: string
  bankAccounts: BankAccount[]
  categorySummary: CategorySummary
}

export const RightSidebar = ({
  username,
  email,
  bankAccounts,
  categorySummary,
}: RightSidebarProps) => {
  return (
    <aside className="border-l border-l-slate-400/30 lg:flex lg:h-full lg:w-[355px] lg:flex-col">
      <div className="h-32 bg-[url(/images/gradient-mesh.svg)] bg-cover" />

      <div className="p-5">
        <Avatar className="-mt-14 mb-4 h-24 w-24 border-[10px] border-white shadow-md">
          <AvatarImage
            src=""
            width={96}
            height={96}
          />
          <AvatarFallback>{getUserInitials(username)}</AvatarFallback>
        </Avatar>

        <div>
          <h1 className="text-3xl font-semibold">{username}</h1>
          <span className="text-slate-700">{email}</span>
        </div>

        <div className="mt-16">
          <div className="flex justify-between">
            <h2 className="text-xl font-semibold">My Banks</h2>

            <AddBankButton />
          </div>

          <div className="relative mt-6 h-full">
            {bankAccounts[0] && (
              <div className="relative z-20 w-11/12">
                <CreditCard
                  username={username}
                  balance={bankAccounts[0].balance}
                  currency={'USD'}
                  name={bankAccounts[0].name}
                  className="w-full"
                />
              </div>
            )}

            {bankAccounts[1] && (
              <div className="absolute top-[15%] left-[10%] z-10 w-11/12">
                <CreditCard
                  username={username}
                  balance={bankAccounts[1].balance}
                  currency={'USD'}
                  name={bankAccounts[1].name}
                  className="w-full"
                />
              </div>
            )}
          </div>

          <div className="mt-15">
            <h2 className="mb-6 text-xl font-semibold">Transaction Categories</h2>
            <p className="-mt-4 mb-6 text-sm text-slate-600">
              {categorySummary.total} transactions across all accounts
            </p>

            <div
              className="max-h-[470px] space-y-2.5 overflow-y-auto overscroll-contain pr-2"
              role="region"
              aria-label="Transaction categories"
              tabIndex={0}
            >
              {categorySummary.categories.slice(0, 5).map(({ category, count, percentage }) => (
                <CategoryCountBar
                  key={category}
                  percentaje={percentage}
                  amount={count}
                  type={category}
                />
              ))}
              {categorySummary.total === 0 && (
                <p className="text-sm text-slate-600">No transactions yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </aside>
  )
}
