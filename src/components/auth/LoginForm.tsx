'use client'

import { Loader2 } from 'lucide-react'
import { useActionState, useState } from 'react'

import { login, type LoginState } from '@/app/login/actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function LoginForm({ next }: { next?: string }) {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(
    login,
    null,
  )
  const [showPassword, setShowPassword] = useState(false)
  // A classified flag from the action, not a substring of the message, so
  // rewording a message cannot change how it is presented.
  const isNotice = state?.kind === 'inactive' || state?.kind === 'unavailable'

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {next ? <input type="hidden" name="next" value={next} /> : null}

      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          autoFocus
          required
          disabled={pending}
          className="h-10"
        />
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="password">Password</Label>
          <button
            type="button"
            className="text-brand-green text-sm font-medium underline-offset-4 hover:underline"
            onClick={() => setShowPassword((current) => !current)}
            aria-pressed={showPassword}
            aria-controls="password"
          >
            {showPassword ? 'Hide' : 'Show'}
          </button>
        </div>
        <Input
          id="password"
          name="password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          required
          disabled={pending}
          className="h-10"
        />
      </div>

      {state?.error ? (
        <p
          role="alert"
          aria-live="assertive"
          className={
            isNotice ? 'text-sm text-amber-700' : 'text-destructive text-sm'
          }
        >
          {state.error}
        </p>
      ) : null}

      <Button
        type="submit"
        disabled={pending}
        aria-busy={pending}
        className="h-10 w-full"
      >
        {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
        {pending ? 'Logging in…' : 'Log In'}
      </Button>
    </form>
  )
}
