'use client'

import { useActionState, useEffect } from 'react'
import Link from 'next/link'
import { Button } from '@/components/primitives/Button'
import { FieldShell, TextField } from '@/components/primitives/Field'
import { Notice } from '@/components/primitives/Feedback'
import { requestPasswordResetAction, updatePasswordAction } from '@/app/members/actions'

const initial = { error: '', success: '' }

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordResetAction, initial)
  if (state.success) return <Notice tone="success">{state.success}</Notice>
  return (
    <form action={action} className="flex flex-col gap-5">
      <FieldShell id="forgot-email" label="Email" required>
        <TextField id="forgot-email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" />
      </FieldShell>
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      <Button type="submit" variant="primary" loading={pending}>
        Email me a reset link
      </Button>
    </form>
  )
}

export function ResetPasswordForm({ tokenHash }: { tokenHash?: string }) {
  const [state, action, pending] = useActionState(updatePasswordAction, initial)
  // The one-time token arrives in the address. Take it out of the address bar
  // (the form keeps its own copy) so it is not left in history or picked up
  // by analytics as the page address.
  useEffect(() => {
    if (tokenHash && window.location.search) window.history.replaceState(null, '', window.location.pathname)
  }, [tokenHash])
  if (state.success) {
    return (
      <div className="flex flex-col gap-4">
        <Notice tone="success">{state.success}</Notice>
        <Button href="/members" variant="primary">
          Go to the members area
        </Button>
      </div>
    )
  }
  return (
    <form action={action} className="flex flex-col gap-5">
      {tokenHash ? <input type="hidden" name="token_hash" value={tokenHash} /> : null}
      <FieldShell id="reset-password" label="New password" required helper="At least 8 characters.">
        <TextField id="reset-password" name="password" type="password" required minLength={8} autoComplete="new-password" />
      </FieldShell>
      <FieldShell id="reset-confirm" label="Type it again" required>
        <TextField id="reset-confirm" name="confirm_password" type="password" required minLength={8} autoComplete="new-password" />
      </FieldShell>
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      {state.error ? (
        <p className="m-0 text-sm">
          <Link href="/members/forgot-password">Email me a new reset link</Link>
        </p>
      ) : null}
      <Button type="submit" variant="primary" loading={pending}>
        Save new password
      </Button>
    </form>
  )
}
