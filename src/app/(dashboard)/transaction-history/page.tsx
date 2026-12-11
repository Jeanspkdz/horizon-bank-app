import { redirect } from 'next/navigation'
import { Suspense } from 'react'

import { getLoggedInUser } from '@/modules/auth/actions/auth'
import { getBankAccountsByUser } from '@/modules/bankAccounts/actions'
import { TransactionPanel } from '@/modules/transactions/components/transaction-panel'
import { TransactionPanelSkeleton } from '@/modules/transactions/components/transaction-panel-skeleton'

async function TransactionHistoryPage() {
  const user = await getLoggedInUser()
  if (!user.success) {
    redirect('/sign-in')
  }

  const bankAccountsPromise = getBankAccountsByUser({
    userId: user.data.id,
  })

  return (
    <Suspense fallback={<TransactionPanelSkeleton />}>
      <TransactionPanel bankAccountsPromise={bankAccountsPromise} />
    </Suspense>
  )
}

export default TransactionHistoryPage
