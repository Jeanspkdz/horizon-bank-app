import type { BankAccount } from '@/modules/bankAccounts/types'
import type { Transaction } from '@/modules/transactions/types'

export function buildAccountTabs(
  accounts: Pick<BankAccount, 'id' | 'name' | 'shareableId'>[],
  transactions: Transaction[],
) {
  return accounts.map((account) => ({
    id: account.id,
    name:
      accounts.filter((other) => other.name === account.name).length > 1
        ? `${account.name} (${account.shareableId.slice(-4)})`
        : account.name,
    transactions: transactions.filter((transaction) => transaction.bankAccountId === account.id),
  }))
}
