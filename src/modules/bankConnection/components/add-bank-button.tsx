'use client'

import { Plus } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { usePlaidLink } from 'react-plaid-link'
import { toast } from 'sonner'

import { Button } from '@/modules/core/components/ui/button'

import { createLinkToken, setUpBankAccountIntegration } from '../actions/plaid'

function LinkSession({
  token,
  onFinish,
  onSaving,
}: {
  token: string
  onFinish: (error?: string) => void
  onSaving: () => void
}) {
  const opened = useRef(false)
  const saving = useRef(false)
  const { open, ready, error } = usePlaidLink({
    token,
    onSuccess: async (publicToken) => {
      if (saving.current) return
      saving.current = true
      onSaving()
      try {
        const result = await setUpBankAccountIntegration({ publicToken })
        if (!result.success) {
          onFinish(result.error.message)
          return
        }
        onFinish()
      } catch {
        onFinish('Could not save your bank. Please try again.')
      }
    },
    onExit: (exitError) => {
      if (saving.current) return
      onFinish(exitError ? 'Plaid could not connect your bank. Please try again.' : '')
    },
  })
  useEffect(() => {
    if (!ready || opened.current) return
    opened.current = true
    open()
  }, [ready, open])
  useEffect(() => {
    if (error) onFinish('Could not load Plaid. Check your connection and browser blockers.')
  }, [error, onFinish])
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!opened.current) onFinish('Plaid took too long to load. Please try again.')
    }, 30000)
    return () => window.clearTimeout(timer)
  }, [onFinish])
  return null
}

export function AddBankButton() {
  const router = useRouter()
  const [token, setToken] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [stage, setStage] = useState('Connecting...')
  const attempt = useRef(0)
  const locked = useRef(false)
  const finish = useCallback(
    (error?: string) => {
      attempt.current += 1
      locked.current = false
      setBusy(false)
      setToken(null)
      if (error) {
        setMessage(error)
        toast.error(error)
      } else if (error === undefined) {
        toast.success('Bank connected successfully')
        router.refresh()
      }
    },
    [router],
  )
  const onSaving = useCallback(() => setStage('Saving bank...'), [])
  async function connect() {
    if (locked.current) return
    locked.current = true
    const currentAttempt = ++attempt.current
    setMessage(null)
    setStage('Connecting...')
    setBusy(true)
    const timer = window.setTimeout(() => {
      if (attempt.current === currentAttempt)
        finish('Bank linking took too long to start. Please try again.')
    }, 30000)
    try {
      const result = await createLinkToken()
      if (currentAttempt !== attempt.current) return
      if (!result.success) {
        finish(result.error.message)
        return
      }
      setStage('Complete in Plaid...')
      setToken(result.data)
    } catch {
      if (currentAttempt === attempt.current)
        finish('Could not start bank linking. Please try again.')
    } finally {
      window.clearTimeout(timer)
    }
  }
  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        variant="ghost"
        className="cursor-pointer text-slate-600"
        disabled={busy}
        aria-busy={busy}
        onClick={connect}
      >
        <Plus />
        {busy ? stage : 'Add Bank'}
      </Button>
      {message && (
        <p
          role="alert"
          className="max-w-56 text-right text-xs text-slate-600"
        >
          {message}
        </p>
      )}
      {token && (
        <LinkSession
          key={token}
          token={token}
          onFinish={finish}
          onSaving={onSaving}
        />
      )}
    </div>
  )
}
