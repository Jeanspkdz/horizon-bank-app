import { createColumnHelper } from '@tanstack/react-table'
import { ArrowLeftRight, ArrowUpDown, Store } from 'lucide-react'
import Image from 'next/image'

import { Badge } from '@/modules/core/components/ui/badge'
import { Button } from '@/modules/core/components/ui/button'
import { formatDate, formatMoney } from '@/modules/core/lib/format'
import { cn } from '@/modules/core/lib/utils'

import { Transaction } from '../../types'

const columnHelper = createColumnHelper<Transaction>()
export const defaultColumns = [
  columnHelper.accessor((row) => row.merchantName, {
    header: () => (
      <Button
        variant={'ghost'}
        className="hover:cursor-pointer"
      >
        Transaction
        <ArrowUpDown />
      </Button>
    ),
    cell: (info) => (
      <div className="flex items-center gap-x-2 font-medium">
        {info.row.original.merchantLogoUrl ? (
          <Image
            className="rounded-full"
            src={info.row.original.merchantLogoUrl}
            alt="Logo"
            width={48}
            height={48}
          />
        ) : (
          <div
            className="flex size-12 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600"
            aria-hidden="true"
          >
            {info.row.original.source === 'local' ||
            info.row.original.category.toLowerCase().startsWith('transfer_') ? (
              <ArrowLeftRight
                size={24}
                strokeWidth={1.75}
              />
            ) : (
              <Store
                size={24}
                strokeWidth={1.75}
              />
            )}
          </div>
        )}

        <div className="min-w-0">
          <span
            className="block max-w-[24ch] truncate"
            title={info.getValue()}
          >
            {info.renderValue()}
          </span>
          {info.row.original.note && (
            <span
              className="block max-w-[24ch] truncate text-xs text-slate-500"
              title={info.row.original.note}
            >
              {info.row.original.note}
            </span>
          )}
        </div>
      </div>
    ),
    id: 'transaction',
  }),
  columnHelper.accessor('amount', {
    header: () => (
      <Button
        variant={'ghost'}
        className="hover:cursor-pointer"
      >
        Amount
        <ArrowUpDown />
      </Button>
    ),
    cell: (info) => (
      <span
        className={cn('font-semibold', info.getValue() < 0 ? 'text-red-500' : 'text-green-600')}
      >
        {formatMoney(info.getValue(), 'USD')}
      </span>
    ),
    sortingFn: 'alphanumeric',
    sortUndefined: 'last',
    id: 'amount',
  }),
  columnHelper.accessor('status', {
    cell: (info) => (
      <Badge
        variant={info.getValue()}
        className="capitalize"
      >
        <div className="mr-1 h-2 w-2 rounded-full bg-current"></div>
        {info.getValue()}
      </Badge>
    ),
    header: () => (
      <Button
        variant={'ghost'}
        className="hover:cursor-pointer"
      >
        Status
        <ArrowUpDown />
      </Button>
    ),
    id: 'status',
  }),
  columnHelper.accessor('datetime', {
    cell: (info) => <span>{formatDate(info.getValue())}</span>,
    header: () => (
      <Button
        variant={'ghost'}
        className="hover:cursor-pointer"
      >
        Datetime
        <ArrowUpDown />
      </Button>
    ),
    id: 'datetime',
    invertSorting: true,
  }),
  columnHelper.accessor('category', {
    cell: (info) => <Badge className="capitalize">{info.getValue()}</Badge>,
    header: () => (
      <Button
        variant={'ghost'}
        className="hover:cursor-pointer"
      >
        Category
        <ArrowUpDown />
      </Button>
    ),
    id: 'category',
  }),
]
