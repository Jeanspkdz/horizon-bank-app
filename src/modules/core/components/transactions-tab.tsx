import type { BankAccount } from '@/modules/bankAccounts/types'
import { TransactionsTable } from '@/modules/transactions/components/transaction-table'
import { Transaction } from '@/modules/transactions/types'

import { buildAccountTabs } from '../lib/account-tabs'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs'

interface TransactionsTabProps {
  bankAccounts: BankAccount[]
  transactions: Transaction[]
}

export const TransactionsTab = ({ bankAccounts, transactions }: TransactionsTabProps) => {
  const accounts = buildAccountTabs(bankAccounts, transactions)

  return (
    <>
      <h2 className="mb-4 text-2xl font-bold">Recent Transactions</h2>

      <Tabs defaultValue={accounts[0]?.id}>
        <TabsList className="flex flex-wrap gap-y-2 bg-transparent">
          {accounts.map(({ id, name }) => (
            <TabsTrigger
              value={id}
              key={id}
              className="data-[state=active]:border-b-brand-blue data-[state=active]:text-brand-blue rounded-none px-6 py-4 data-[state=active]:border-b-2 data-[state=active]:bg-transparent data-[state=active]:shadow-none"
            >
              {name}
            </TabsTrigger>
          ))}
        </TabsList>

        {accounts.map(({ id, transactions: value }) => (
          <TabsContent
            value={id}
            key={id}
            className="mt-6"
          >
            <TransactionsTable
              data={value}
              showFull={false}
            />
          </TabsContent>
        ))}
      </Tabs>
    </>
  )
}
