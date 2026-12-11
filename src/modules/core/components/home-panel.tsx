import { redirect } from 'next/navigation'

import { getLoggedInUser } from '@/modules/auth/actions/auth'
import { getBankAccountsByUser } from '@/modules/bankAccounts/actions'
import { Heading } from '@/modules/core/components/heading'
import { RightSidebar } from '@/modules/core/components/right-sidebar'
import {
  getBankTransactionsByAccount,
  getTransactionCategorySummary,
} from '@/modules/transactions/actions'

import { DoughnutChart } from './doughnut-chart'
import { TransactionsTab } from './transactions-tab'

export const HomePanel = async () => {
  const response = await getLoggedInUser()

  if (!response.success) {
    redirect('/sign-in')
  }
  const user = response.data

  const bankAccounts = await getBankAccountsByUser({
    userId: user.id,
  })

  const [transactions, categorySummary] = await Promise.all([
    Promise.all(
      bankAccounts.map(async (bankAccount) => {
        return getBankTransactionsByAccount({
          bankAccountId: bankAccount.id,
          includeOptions: {
            bankAccount: true,
          },
          pagOptions: {
            limit: 10,
          },
        })
      }),
    ),
    getTransactionCategorySummary(),
  ])
  const transactionsFlatted = transactions.flat(1)

  return (
    <div className="flex">
      <div className="w-full p-5">
        <div className="mb-8">
          <Heading
            type="greeting"
            title="Welcome"
            subtitle="Access and manage your account and transactions efficiently"
            name={`${user?.firstName} ${user?.lastName}`}
          />
        </div>

        {
          <div>
            <DoughnutChart
              data={bankAccounts}
              dataKey={'balance'}
              nameKey={'name'}
            />
          </div>
        }

        <div className="mt-8 max-w-full">
          <TransactionsTab
            bankAccounts={bankAccounts}
            transactions={transactionsFlatted}
          />
        </div>
      </div>

      <div className="hidden xl:block">
        <RightSidebar
          bankAccounts={bankAccounts}
          email={user!.email}
          username={`${user?.firstName} ${user?.lastName}`}
          categorySummary={categorySummary}
        />
      </div>
    </div>
  )
}
