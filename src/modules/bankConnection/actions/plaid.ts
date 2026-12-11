'use server'

import { revalidatePath } from 'next/cache'
import {
  CountryCode,
  ItemPublicTokenExchangeRequest,
  LinkTokenCreateRequest,
  ProcessorTokenCreateRequest,
  ProcessorTokenCreateRequestProcessorEnum,
  Products,
} from 'plaid'

import { getLoggedInUser } from '@/modules/auth/actions/auth'
import { User } from '@/modules/auth/types'
import { createBankAccount, getBankAccountsByUser } from '@/modules/bankAccounts/actions'
import { createBankConnection } from '@/modules/bankConnection/actions/bank-connection'
import { generateFundingSource } from '@/modules/bankConnection/actions/dwolla'
import { plaidClient } from '@/modules/bankConnection/lib/plaid'
import { LinkToken } from '@/modules/bankConnection/types'
import { DefaultError, toResponseError } from '@/modules/core/errors'
import { Response } from '@/modules/core/types'

import { bankAccountIdentity } from '../lib/account-identity'
import { getBankConnectionsByUserId } from './bank-connection'

export async function createLinkTokenForUpdateMode(
  user: User,
  accessToken: string,
): Promise<Response<LinkToken>> {
  const request = {
    client_name: `${user.firstName} ${user.lastName}`,
    language: 'en',
    country_codes: ['US'] as CountryCode[],
    user: {
      client_user_id: user.accountId,
    },
    access_token: accessToken,
  } satisfies LinkTokenCreateRequest

  try {
    const response = await plaidClient.linkTokenCreate(request)
    const linkToken = response.data.link_token

    return {
      success: true,
      data: linkToken,
    }
  } catch (error) {
    console.log('[ERR_CREATE_LINK_TOKEN]', error)

    return {
      success: false,
      error: toResponseError(new DefaultError('Something went wrong')),
    }
  }
}

export async function createLinkToken(): Promise<Response<LinkToken>> {
  const session = await getLoggedInUser()
  if (!session.success) return session
  const user = session.data
  const request = {
    client_name: `${user.firstName} ${user.lastName}`,
    language: 'en',
    country_codes: ['US'] as CountryCode[],
    user: {
      client_user_id: user.accountId,
    },
    products: [Products.Auth, Products.Transactions] as Products[],
  } satisfies LinkTokenCreateRequest

  try {
    const response = await plaidClient.linkTokenCreate(request)
    const linkToken = response.data.link_token

    return {
      success: true,
      data: linkToken,
    }
  } catch (error) {
    console.log('[ERR_CREATE_LINK_TOKEN]', error)

    return {
      success: false,
      error: toResponseError(new DefaultError('Something went wrong')),
    }
  }
}

interface ExchangePublicTokenRequest {
  publicToken: string
}
export async function exchangePublicToken({ publicToken }: ExchangePublicTokenRequest) {
  const request: ItemPublicTokenExchangeRequest = {
    public_token: publicToken,
  }
  try {
    const exchangeTokenResponse = await plaidClient.itemPublicTokenExchange(request)
    const accessToken = exchangeTokenResponse.data.access_token
    const itemId = exchangeTokenResponse.data.item_id

    return {
      accessToken,
      itemId,
    }
  } catch (error) {
    console.log('[ERR_EXCHANGE_PUBLIC_TOKEN]', error)
    throw new DefaultError('Something went wrong')
  }
}

interface CreateProcessorTokenRequest {
  accessToken: string
  accountId: string
}
export async function createProcessorToken({
  accessToken,
  accountId,
}: CreateProcessorTokenRequest) {
  try {
    // Create proccessor token
    const processorTokenRequest: ProcessorTokenCreateRequest = {
      access_token: accessToken,
      account_id: accountId,
      processor: ProcessorTokenCreateRequestProcessorEnum.Dwolla,
    }

    const processorTokenResponse = await plaidClient.processorTokenCreate(processorTokenRequest)
    const processorToken = processorTokenResponse.data.processor_token

    return processorToken
  } catch (error) {
    console.log('[ERR_CREATE_PROCESSOR_TOKEN]', error)
    throw new DefaultError('Something went wrong')
  }
}

interface SetUpBankAccountIntegrationRequest {
  publicToken: string
}
export async function setUpBankAccountIntegration({
  publicToken,
}: SetUpBankAccountIntegrationRequest): Promise<Response<null>> {
  let step = 'authenticate'
  try {
    const session = await getLoggedInUser()
    if (!session.success) return session
    const user = session.data
    if (!publicToken?.trim()) throw new DefaultError('Missing bank linking token')
    step = 'exchange bank token'
    const { accessToken, itemId } = await exchangePublicToken({ publicToken })

    step = 'retrieve bank accounts'
    const auth = (await plaidClient.authGet({ access_token: accessToken })).data
    const accounts = auth.accounts.filter(
      (account) =>
        account.type === 'depository' &&
        (account.subtype === 'checking' || account.subtype === 'savings'),
    )
    if (!accounts.length) throw new DefaultError('Select a checking or savings account')

    const existingAccounts = await getBankAccountsByUser({ userId: user.id })
    const connections = await getBankConnectionsByUserId({ userId: user.id })
    const identities = new Set<string>()
    for (const connection of connections) {
      const linkedAccounts = existingAccounts.filter(
        (account) => account.bankConnectionId === connection.id,
      )
      if (!linkedAccounts.length) continue
      const existingAuth = (await plaidClient.authGet({ access_token: connection.accessToken }))
        .data
      for (const number of existingAuth.numbers.ach) {
        if (linkedAccounts.some((account) => account.externalAccountId === number.account_id)) {
          identities.add(bankAccountIdentity(number.account, number.routing))
        }
      }
    }
    const pendingAccounts: Array<{ account: (typeof accounts)[number]; fundingSourceUrl: string }> =
      []

    for (const account of accounts) {
      const number = auth.numbers.ach.find((number) => number.account_id === account.account_id)
      const identity = number ? bankAccountIdentity(number.account, number.routing) : undefined
      if (identity && identities.has(identity)) continue
      if (existingAccounts.some((existing) => existing.externalAccountId === account.account_id))
        continue
      //Create processor token
      step = 'create payment processor token'
      const processorToken = await createProcessorToken({
        accessToken,
        accountId: account.account_id,
      })

      // Represents a bank account linked to a customer, used as a source or destination for transactions.
      step = 'create Dwolla funding source'
      const fundingSourceUrl = await generateFundingSource({
        customerId: user.dwollaCustomerUrl.split('/').pop() as string,
        processorToken,
        bankName: account.name,
        type: account.subtype as 'checking' | 'savings',
      })

      if (
        existingAccounts.some((existing) => existing.fundingSourceUrl === fundingSourceUrl) ||
        pendingAccounts.some((pending) => pending.fundingSourceUrl === fundingSourceUrl)
      )
        continue
      pendingAccounts.push({ account, fundingSourceUrl })
      if (identity) identities.add(identity)
    }

    if (!pendingAccounts.length) {
      return {
        success: false,
        error: toResponseError(new DefaultError('These bank accounts are already connected.')),
      }
    }
    step = 'save bank connection'
    const bankConnectionCreated = await createBankConnection({
      userId: user.id,
      accessToken,
      itemId,
    })
    for (const { account, fundingSourceUrl } of pendingAccounts) {
      //Store in Appwrite DB
      step = 'save bank account'
      await createBankAccount({
        name: account.name,
        officialName: account.official_name ?? account.name,
        type: account.type,
        subtype: account.subtype ?? 'unknown',
        fundingSourceUrl,
        externalAccountId: account.account_id,
        balance: account.balances.available ?? account.balances.current ?? 0,
        bankConnectionId: bankConnectionCreated.id,
      })
    }

    revalidatePath('/', 'layout')
    return {
      success: true,
      data: null,
    }
  } catch (error) {
    console.error('[ERR_SETTING_UP_ACCOUNT]', {
      step,
      message: error instanceof Error ? error.message : 'Unknown error',
    })

    return {
      success: false,
      error: toResponseError(new DefaultError(`Could not ${step}. Please try again.`)),
    }
  }
}
