'use server'
import { createHash } from 'node:crypto'

import { revalidatePath } from 'next/cache'
import { ZodError } from 'zod'

import { getLoggedInUser } from '@/modules/auth/actions/auth'
import { getBankAccount, getBankAccountsByUser } from '@/modules/bankAccounts/actions'
import { calculateAccountBalance } from '@/modules/bankAccounts/lib/balance'
import { createAdminClient } from '@/modules/core/actions/appwrite'
import { DefaultError, toResponseError } from '@/modules/core/errors'
import { Response } from '@/modules/core/types'

import { transferStore } from '../lib/store'
import { TransferRequestSchema, TransferRequest } from '../schemas'
export async function makeTransfer(input: TransferRequest): Promise<Response<string>> {
  let tx: string | undefined
  try {
    const values = TransferRequestSchema.parse(input)
    const session = await getLoggedInUser()
    if (!session.success) return session
    const owned = await getBankAccountsByUser({ userId: session.data.id })
    const sender = owned.find((a) => a.id === values.senderBankAccountId)
    if (!sender) throw new DefaultError('Select one of your accounts.')
    const [receiver] = await getBankAccount({
      queryFilters: [{ field: 'shareableId', value: values.shareableId }],
    })
    if (!receiver || receiver.id === sender.id)
      throw new DefaultError('Select a different destination account.')
    const { database, tableDB } = await createAdminClient()
    const connection = await tableDB.getRow({
      databaseId: process.env.APPWRITE_DB,
      tableId: process.env.APPWRITE_BANK_CONNECTION_COLLECTION,
      rowId: receiver.bankConnectionId,
    })
    const recipient = await database.getDocument(
      process.env.APPWRITE_DB,
      process.env.APPWRITE_USER_COLLECTION,
      connection.userId,
    )
    if (String(recipient.email).toLowerCase() !== values.recipientEmail.toLowerCase())
      throw new DefaultError('Recipient details do not match.')
    const id = createHash('sha256')
      .update(session.data.id + values.requestId)
      .digest('hex')
      .slice(0, 32)
    const root = `/${process.env.APPWRITE_DB}/tables`
    const transfers = `${root}/local_transfers/rows`
    try {
      const existing = await transferStore(`${transfers}/${id}`)
      if (
        existing.senderId !== sender.id ||
        existing.receiverId !== receiver.id ||
        existing.amountCents !== Math.round(values.amount * 100) ||
        existing.note !== (values.note || '')
      )
        throw new DefaultError('This request was already used for a different transfer.')
      return { success: true, data: id }
    } catch (error) {
      if (
        (
          error as {
            code?: number
          }
        ).code !== 404
      )
        throw error
    }
    const cents = Math.round(values.amount * 100)
    if (Math.round(sender.balance * 100) < cents) throw new DefaultError('Insufficient funds.')
    tx = (await transferStore('/transactions', 'POST', { ttl: 60 })).$id
    const senderRaw = await transferStore(
      `${root}/${process.env.APPWRITE_BANK_ACCOUNT_COLLECTION}/rows/${sender.id}?transactionId=${tx}`,
    )
    const delta = Number(senderRaw.simulationBalanceDeltaCents || 0)
    if (Math.round(calculateAccountBalance(Number(senderRaw.balance), delta) * 100) < cents)
      throw new DefaultError('Insufficient funds.')
    await transferStore(
      `${root}/${process.env.APPWRITE_BANK_ACCOUNT_COLLECTION}/rows/${sender.id}/simulationBalanceDeltaCents/decrement`,
      'PATCH',
      { value: cents, min: -Math.round(senderRaw.balance * 100), transactionId: tx },
    )
    await transferStore(
      `${root}/${process.env.APPWRITE_BANK_ACCOUNT_COLLECTION}/rows/${receiver.id}/simulationBalanceDeltaCents/increment`,
      'PATCH',
      { value: cents, transactionId: tx },
    )
    const date = new Date().toISOString()
    await transferStore(transfers, 'POST', {
      rowId: id,
      transactionId: tx,
      data: {
        senderId: sender.id,
        receiverId: receiver.id,
        amountCents: cents,
        note: values.note || '',
        datetime: date,
      },
    })
    for (const [account, amount, label, suffix] of [
      [sender, -values.amount, `Transfer to ${receiver.name}`, 'out'],
      [receiver, values.amount, `Transfer from ${sender.name}`, 'in'],
    ] as const) {
      await transferStore(`${root}/${process.env.APPWRITE_TRANSACTION_COLLECTION}/rows`, 'POST', {
        rowId: id.slice(0, 28) + suffix,
        transactionId: tx,
        data: {
          bankAccountId: account.id,
          amount,
          merchantName: label,
          merchantLogoUrl: null,
          status: 'success',
          category: 'other',
          datetime: date,
          externalTransactionId: `local:${id}:${suffix}`,
          transferId: id,
          note: values.note || '',
          source: 'local',
        },
      })
    }
    await transferStore(`/transactions/${tx}`, 'PATCH', { commit: true })
    tx = undefined
    revalidatePath('/', 'layout')
    return { success: true, data: id }
  } catch (error) {
    if (!(error instanceof DefaultError) && !(error instanceof ZodError)) {
      console.error('[TRANSFER_FAILED]', {
        code: (
          error as {
            code?: number
          }
        ).code,
        message: error instanceof Error ? error.message : 'Unknown error',
      })
    }
    if (tx) await transferStore(`/transactions/${tx}`, 'PATCH', { rollback: true }).catch(() => {})
    return {
      success: false,
      error: toResponseError(
        new DefaultError(
          error instanceof DefaultError
            ? error.message
            : error instanceof ZodError
              ? 'Check the transfer details and amount.'
              : 'Transfer could not be completed. Please retry.',
        ),
      ),
    }
  }
}
