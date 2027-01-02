'use client'

import { Loader2 } from 'lucide-react'
import { useFormStatus } from 'react-dom'

import { logout } from '@/app/login/actions'
import { Button } from '@/components/ui/button'

function LogoutSubmitButton() {
  const { pending } = useFormStatus()

  return (
    <Button
      type="submit"
      variant="outline"
      disabled={pending}
      aria-busy={pending}
    >
      {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
      {pending ? 'Logging out…' : 'Log out'}
    </Button>
  )
}

export function LogoutButton() {
  return (
    <form action={logout}>
      <LogoutSubmitButton />
    </form>
  )
}
