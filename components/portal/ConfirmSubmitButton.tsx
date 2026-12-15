'use client'

import type { ReactNode } from 'react'
import { Button } from '@/components/primitives/Button'

/** Submit button that asks before a permanent action goes through. */
export function ConfirmSubmitButton({ message, children, variant = 'ghost', size = 'sm' }: { message: string; children: ReactNode; variant?: 'primary' | 'secondary' | 'ghost'; size?: 'sm' | 'md' }) {
  return (
    <Button
      type="submit"
      variant={variant}
      size={size}
      onClick={(event) => {
        if (!window.confirm(message)) event.preventDefault()
      }}
    >
      {children}
    </Button>
  )
}
