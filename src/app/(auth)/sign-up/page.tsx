'use client'

import { useEffect, useState } from 'react'

import { ConnectBankPanel } from '@/modules/auth/components/connect-bank-pannel'
import { FormSignUp } from '@/modules/auth/components/form-sign-up'
import { User } from '@/modules/auth/types'
import { createLinkToken } from '@/modules/bankConnection/actions/plaid'

function SignUpPage() {
  const [user, setUser] = useState<null | User>(null)
  const [linkToken, setLinkToken] = useState<string>('')

  const updateUser = (user: User) => {
    setUser(user)
  }

  useEffect(() => {
    if (!user) return

    const getLinkToken = async () => {
      const response = await createLinkToken()
      if (response.success) {
        setLinkToken(response.data)
      }
    }

    getLinkToken()
  }, [user])

  return (
    <section className="max-w-10/12 min-w-7/12 py-16 lg:max-w-[420px]">
      {user == null ? (
        <FormSignUp updateUser={updateUser} />
      ) : (
        <ConnectBankPanel
          user={user}
          linkToken={linkToken}
        />
      )}
    </section>
  )
}

export default SignUpPage
