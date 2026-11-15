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
  const inactive = state?.error?.includes('inactive') ?? false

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
          required
          className="h-10"
        />
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="password">Password</Label>
          <button
            type="button"
            className="text-sm font-medium text-[#1E7A1C] underline-offset-4 hover:underline"
            onClick={() => setShowPassword((current) => !current)}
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
          className="h-10"
        />
      </div>

      {state?.error ? (
        <p
          className={
            inactive
              ? 'text-sm text-amber-700'
              : 'text-sm text-red-700'
          }
          role="alert"
        >
          {state.error}
        </p>
      ) : null}

      <Button type="submit" disabled={pending} className="h-10 w-full">
        {pending ? <Loader2 className="animate-spin" /> : null}
        Log In
      </Button>
    </form>
  )
}
