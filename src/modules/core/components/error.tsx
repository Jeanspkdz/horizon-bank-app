import { AlertCircle, RefreshCcw } from 'lucide-react'

interface ErrorComponentProps {
  title?: string
  message?: string
  onRetry?: () => void
}
export const ErrorFallback = ({
  title = 'Error',
  message = 'Something went wrong',
  onRetry,
}: ErrorComponentProps) => {
  return (
    <div className="max-w-[500px] rounded-lg border border-red-200 bg-red-50 p-6">
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-500" />

        <div className="min-w-0 flex-1">
          <h3 className="mb-1 text-sm font-medium text-red-800">{title}</h3>
          <p className="text-sm text-red-700">{message}</p>

          {onRetry && (
            <div className="mt-3 flex gap-2">
              <button
                onClick={onRetry}
                className="inline-flex items-center gap-1 rounded-md border border-red-300 bg-red-100 px-3 py-1.5 text-xs font-medium text-red-800 transition-colors hover:bg-red-200"
              >
                <RefreshCcw className="h-3 w-3" />
                Reintentar
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
