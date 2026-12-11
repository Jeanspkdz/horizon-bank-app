'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Loader } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { use, useEffect, useState, useRef, Suspense } from 'react'
import { SubmitHandler, useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { BankAccount } from '@/modules/bankAccounts/types'
import { AsyncBankCardSelect } from '@/modules/core/components/async-bank-card-select'
import { BankCardSelect } from '@/modules/core/components/bank-card-select'
import { Button } from '@/modules/core/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/modules/core/components/ui/form'
import { Input } from '@/modules/core/components/ui/input'
import { Skeleton } from '@/modules/core/components/ui/skeleton'
import { Textarea } from '@/modules/core/components/ui/textarea'
import { TransferFormSchema } from '@/modules/transfers/schemas'

import { makeTransfer } from '../actions'

interface TransferPanelProps {
  bankAccountsPromise: Promise<BankAccount[]>
  userEmail: string
}

export const TransferPanel = ({ bankAccountsPromise, userEmail }: TransferPanelProps) => {
  const router = useRouter()
  const requestId = useRef<{ id: string; signature: string } | null>(null)
  const [destinationMode, setDestinationMode] = useState('own')
  const form = useForm<TransferFormSchema>({
    resolver: zodResolver(TransferFormSchema),
    defaultValues: {
      amount: 0,
      bankAccountId: '',
      note: '',
      recipientEmail: '',
      sharableId: '',
    },
  })

  const onSubmit: SubmitHandler<TransferFormSchema> = async (values) => {
    const signature = JSON.stringify(values)
    if (requestId.current?.signature !== signature)
      requestId.current = { id: crypto.randomUUID(), signature }
    try {
      const response = await makeTransfer({
        requestId: requestId.current.id,
        recipientEmail: values.recipientEmail,
        amount: values.amount,
        senderBankAccountId: values.bankAccountId,
        shareableId: values.sharableId,
        note: values.note,
      })

      if (response.success) {
        requestId.current = null
        toast.success('Transaction completed successfully')
        form.reset()
        router.refresh()
      } else {
        toast.error(response.error.message)
      }
    } catch {
      toast.error('Could not confirm the transfer. Retry without changing its details.')
    }
  }

  const sourceId = form.watch('bankAccountId')
  useEffect(() => {
    if (destinationMode === 'own') form.setValue('sharableId', '')
  }, [sourceId, destinationMode, form])
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <div>
          <div className="mt-5 mb-8">
            <h2 className="text-lg font-bold">Transfer Details</h2>
            <p className="text-slate-700">Enter the details of the recipient</p>
          </div>

          <div className="space-y-8">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_2fr] md:items-start md:gap-12">
              <div className="min-w-0">
                <h4 className="font-medium"> Select Source Bank</h4>
                <p className="text-slate-700">
                  Select the bank account you want to transfer funds from
                </p>
              </div>

              <div className="min-w-0">
                <FormField
                  control={form.control}
                  name="bankAccountId"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Suspense fallback={<Skeleton className="h-10 w-[190px]" />}>
                          <AsyncBankCardSelect
                            bankAccontsPromise={bankAccountsPromise}
                            onValueChange={field.onChange}
                            value={field.value}
                          />
                        </Suspense>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_2fr] md:items-start md:gap-12">
              <div className="min-w-0">
                <h4 className="font-medium"> Transfer Note (Optional)</h4>
                <p className="text-slate-700">
                  Please provide any additional information or instructions related to the transfer
                </p>
              </div>

              <div className="min-w-0">
                <FormField
                  control={form.control}
                  name="note"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Textarea
                          {...field}
                          placeholder="Enter a note for this transfer (optional)"
                          className="resize-none"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12">
          <div className="mt-5 mb-8">
            <h2 className="text-lg font-bold">Bank account details</h2>
            <p className="text-slate-700">Enter the bank account details of the recipient</p>
          </div>

          <div className="space-y-8">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_2fr] md:items-start md:gap-12">
              <div>
                <h4 className="font-medium">Recipient</h4>
                <p className="text-slate-700">Choose who will receive the transfer</p>
              </div>
              <div
                className="inline-flex w-fit max-w-full items-center rounded-lg border border-slate-200 bg-slate-100 p-1"
                role="group"
                aria-label="Destination type"
              >
                {[
                  ['own', 'My accounts'],
                  ['other', 'Another recipient'],
                ].map(([value, label]) => (
                  <Button
                    key={value}
                    type="button"
                    variant="ghost"
                    className={`h-9 rounded-md px-4 text-sm shadow-none transition-colors ${destinationMode === value ? 'text-brand-blue bg-white shadow-sm hover:bg-white' : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'}`}
                    aria-pressed={destinationMode === value}
                    onClick={() => {
                      setDestinationMode(value)
                      form.setValue('sharableId', '')
                      form.setValue('recipientEmail', value === 'own' ? userEmail : '')
                    }}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            </div>
            {destinationMode === 'own' && (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_2fr] md:items-start md:gap-12">
                <div>
                  <h4 className="font-medium">Destination account</h4>
                  <p className="text-slate-700">Select the account you want to transfer funds to</p>
                </div>
                <div
                  className="min-w-0"
                  aria-label="Destination account"
                >
                  <Suspense fallback={<Skeleton className="h-10 w-full" />}>
                    <OwnDestination
                      accountsPromise={bankAccountsPromise}
                      sourceId={sourceId}
                      value={form.watch('sharableId')}
                      onChange={(value) => {
                        form.setValue('sharableId', value, { shouldValidate: true })
                        form.setValue('recipientEmail', userEmail)
                      }}
                    />
                  </Suspense>
                  {form.formState.errors.sharableId && (
                    <p className="mt-2 text-sm text-red-500">Select a destination account.</p>
                  )}
                </div>
              </div>
            )}
            {destinationMode === 'other' && (
              <>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_2fr] md:items-start md:gap-12">
                  <div className="min-w-0">
                    <h4 className="font-medium">Recipient&apos;s Email Address</h4>
                  </div>

                  <div className="min-w-0">
                    <FormField
                      control={form.control}
                      name="recipientEmail"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input
                              placeholder="Enter recipient's email address"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_2fr] md:items-start md:gap-12">
                  <div className="min-w-0">
                    <h4 className="font-medium">Recipient&apos;s Shareable ID</h4>
                  </div>

                  <div className="min-w-0">
                    <FormField
                      control={form.control}
                      name="sharableId"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input
                              placeholder="Enter sharable ID"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              </>
            )}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_2fr] md:items-start md:gap-12">
              <div className="min-w-0">
                <h4 className="font-medium">Amount</h4>
                <p className="text-slate-700">Enter the amount in USD (minimum $5.00)</p>
              </div>

              <div className="min-w-0">
                <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Input
                          placeholder="ex 5.00"
                          {...field}
                          type="number"
                          min="5"
                          step="0.01"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-[1fr_2fr] md:gap-12">
          <Button
            className="bg-brand-blue hover:bg-brand-blue/90 w-full py-6 hover:cursor-pointer md:col-start-2"
            type="submit"
            disabled={form.formState.isSubmitting}
          >
            {form.formState.isSubmitting ? <Loader className="animate-spin" /> : 'Transfer Funds'}
          </Button>
        </div>
      </form>
    </Form>
  )
}

function OwnDestination({
  accountsPromise,
  sourceId,
  value,
  onChange,
}: {
  accountsPromise: Promise<BankAccount[]>
  sourceId: string
  value: string
  onChange: (value: string) => void
}) {
  const accounts = use(accountsPromise).filter((account) => account.id !== sourceId)
  const selected = accounts.find((account) => account.shareableId === value)
  return (
    <BankCardSelect
      bankAccounts={accounts}
      value={selected?.id ?? ''}
      onValueChange={(id) => {
        const account = accounts.find((account) => account.id === id)
        if (account) onChange(account.shareableId)
      }}
    />
  )
}
