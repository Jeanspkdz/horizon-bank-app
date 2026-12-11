'use client'

import { LogOut } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'

import { signOut } from '@/modules/auth/actions/auth'

import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from './ui/alert-dialog'
import { Button } from './ui/button'

export function LogoutButton() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const pending = useRef(false)

  async function confirmLogout() {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setError(null)
    try {
      await signOut()
      setOpen(false)
      router.replace('/sign-in')
      router.refresh()
    } catch {
      setError('Could not log out. Please try again.')
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (pending.current) return
        setError(null)
        setOpen(next)
      }}
    >
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          className="cursor-pointer"
          aria-label="Log out"
          title="Log out"
        >
          <LogOut aria-hidden="true" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent
        onEscapeKeyDown={(event) => {
          if (busy) event.preventDefault()
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>Log out of Horizon?</AlertDialogTitle>
          <AlertDialogDescription>
            You will need to sign in again to access your accounts.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <p
            role="alert"
            className="text-sm text-red-600"
          >
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={busy}
            aria-busy={busy}
            className="bg-brand-blue hover:bg-brand-blue/90 cursor-pointer text-white"
            onClick={(event) => {
              event.preventDefault()
              void confirmLogout()
            }}
          >
            {busy ? 'Logging out...' : 'Log out'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
