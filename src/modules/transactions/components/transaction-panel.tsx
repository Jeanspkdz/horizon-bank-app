'use client'

import { use, useEffect, useState } from 'react'

import { BankAccount } from '@/modules/bankAccounts/types'
import { Heading } from '@/modules/core/components/heading'
import { SummaryCard } from '@/modules/transactions/components/summary-card'

import { BankCardSelect } from '../../core/components/bank-card-select'
import { getBankTransactionsByAccount } from '../actions'
import { Transaction } from '../types'
import { TransactionsTable } from './transaction-table'
import { TransactionTableSkeleton } from './transaction-table/transaction-table-skeleton'

interface TransactionPanelProps {
  bankAccountsPromise: Promise<BankAccount[]>
}

export const TransactionPanel = ({ bankAccountsPromise }: TransactionPanelProps) => {
  const bankAccounts = use(bankAccountsPromise)

  const [bankAccountId, setBankAccountId] = useState(bankAccounts[0]?.id ?? '')

  const selectedBankAccount = bankAccounts.find((bankAccount) => bankAccount.id === bankAccountId)

  const [result, setResult] = useState<{
    accountId: string
    status: 'loading' | 'ready' | 'error'
    transactions: Transaction[]
  } | null>(null)
  const [retry, setRetry] = useState(0)
  const isLoading =
    !!selectedBankAccount &&
    (result?.accountId !== selectedBankAccount.id || result.status === 'loading')
  const hasError = result?.accountId === selectedBankAccount?.id && result?.status === 'error'

  useEffect(() => {
    if (!selectedBankAccount) return
    let cancelled = false
    const accountId = selectedBankAccount.id
    setResult({ accountId, status: 'loading', transactions: [] })
    getBankTransactionsByAccount({ bankAccountId: accountId })
      .then((transactions) => {
        if (!cancelled) setResult({ accountId, status: 'ready', transactions })
      })
      .catch(() => {
        if (!cancelled) setResult({ accountId, status: 'error', transactions: [] })
      })
    return () => {
      cancelled = true
    }
  }, [selectedBankAccount, retry])

  return (
    <div className="p-5">
      <div className="flex items-center justify-between">
        <div>
          <Heading
            type="default"
            title="Transaction History"
            subtitle="Gain Insights and Track Your Transactions Over Time"
          />
        </div>

        <BankCardSelect
          bankAccounts={bankAccounts}
          value={bankAccountId}
          onValueChange={setBankAccountId}
        />
      </div>

      <div>
        <SummaryCard
          title={selectedBankAccount?.name ?? 'Unknown'}
          name={selectedBankAccount?.officialName ?? 'Bank Account'}
          balance={selectedBankAccount?.balance ?? 0}
          className="mt-5"
        />

        <div>
          <h2 className="my-5 font-semibold">Transaction History</h2>

          {isLoading ? (
            <TransactionTableSkeleton />
          ) : hasError ? (
            <div
              role="alert"
              className="rounded-md border border-slate-200 p-4 text-sm text-slate-600"
            >
              Could not load transactions.
              <button
                type="button"
                className="text-brand-blue ml-2 font-medium underline"
                onClick={() => setRetry((value) => value + 1)}
              >
                Try again
              </button>
            </div>
          ) : (
            <TransactionsTable data={result?.transactions ?? []} />
          )}
        </div>
      </div>
    </div>
  )
}
