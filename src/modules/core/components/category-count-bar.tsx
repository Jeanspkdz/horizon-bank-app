import { cva, VariantProps } from 'class-variance-authority'
import {
  BadgeDollarSign,
  Car,
  LucideIcon,
  Package,
  Plane,
  TrendingUp,
  Utensils,
} from 'lucide-react'

type CategoriesData = {
  label: string
  icon: LucideIcon
}
export type Category =
  | 'loan_payments'
  | 'travel'
  | 'food_and_drink'
  | 'other'
  | 'income'
  | 'transportation'

const categories: Record<Category, CategoriesData> = {
  loan_payments: {
    label: 'Loan Payments',
    icon: BadgeDollarSign,
  },
  food_and_drink: {
    label: 'Food and Drink',
    icon: Utensils,
  },
  travel: {
    label: 'Travel',
    icon: Plane,
  },
  other: {
    label: 'Others',
    icon: Package,
  },
  income: {
    label: 'Income',
    icon: TrendingUp,
  },
  transportation: {
    label: 'Transportation',
    icon: Car,
  },
}

const categoryCountBar = cva('flex gap-4 items-center px-5 py-4 rounded-2xl font-semibold', {
  variants: {
    type: {
      loan_payments: ['bg-blue-300/15', 'text-blue-600'],
      travel: ['bg-pink-300/15', 'text-pink-600'],
      food_and_drink: ['bg-green-300/15', 'text-green-600'],
      other: ['bg-slate-100', 'text-slate-700'],
      income: ['bg-yellow-300/15', 'text-yellow-600'],
      transportation: ['bg-orange-300/15', 'text-orange-600'],
    },
    size: {
      small: ['text-xs'],
      medium: ['text-base'],
    },
  },
  defaultVariants: {
    type: 'other',
    size: 'medium',
  },
})

const categoryIcon = cva('shrink-0 rounded-full p-3', {
  variants: {
    type: {
      loan_payments: ['bg-blue-400/25'],
      travel: ['bg-pink-400/25'],
      food_and_drink: ['bg-green-400/25'],
      other: ['bg-slate-200'],
      income: ['bg-yellow-400/25'],
      transportation: ['bg-orange-400/25'],
    },
    size: {
      small: ['text-xs'],
      medium: ['text-base'],
    },
  },
  defaultVariants: {
    type: 'other',
    size: 'medium',
  },
})

const categoryBar = cva('rounded-3xl overflow-hidden mt-2 h-2 [&>div]:h-full', {
  variants: {
    type: {
      loan_payments: ['bg-blue-400/25 [&>div]:bg-blue-600'],
      travel: ['bg-pink-400/25 [&>div]:bg-pink-600'],
      food_and_drink: ['bg-green-400/25 [&>div]:bg-green-600'],
      other: ['bg-slate-200 [&>div]:bg-slate-500'],
      income: ['bg-yellow-400/25 [&>div]:bg-yellow-600'],
      transportation: ['bg-orange-400/25 [&>div]:bg-orange-600'],
    },
    size: {
      small: ['text-xs'],
      medium: ['text-base'],
    },
  },
  defaultVariants: {
    type: 'other',
    size: 'medium',
  },
})

type CategorySummaryVariant = VariantProps<typeof categoryCountBar>
type RequiredCategorySummaryVariant = {
  [K in keyof CategorySummaryVariant]: NonNullable<CategorySummaryVariant[K]>
}

interface CategoryProgressProps extends Omit<RequiredCategorySummaryVariant, 'type'> {
  type?: string
  amount: number
  percentaje: number
}

export const CategoryCountBar = ({
  percentaje,
  amount,
  size = 'medium',
  type = 'other',
}: CategoryProgressProps) => {
  const resolvedType: Category = Object.hasOwn(categories, type) ? (type as Category) : 'other'
  const Icon = categories[resolvedType].icon
  const label = Object.hasOwn(categories, type)
    ? categories[resolvedType].label
    : type
        .split('_')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ')

  return (
    <article className={categoryCountBar({ size, type: resolvedType })}>
      <div className={categoryIcon({ size, type: resolvedType })}>
        <Icon
          width={30}
          height={30}
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex w-full justify-between">
          <p>{label}</p>
          <span>{amount}</span>
        </div>

        <div className={categoryBar({ size, type: resolvedType })}>
          <div style={{ width: `${percentaje}%` }}></div>
        </div>
      </div>
    </article>
  )
}
