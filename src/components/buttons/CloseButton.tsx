'use client'

import type { Ref } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import Cancel01Icon from '@hugeicons-pro/core-solid-standard/Cancel01Icon'
import Button from '@/components/buttons/Button'

// React 19: ref is a plain prop, so no forwardRef. Callers focus it on open.
export default function CloseButton({ ref, onClick }: { ref: Ref<HTMLButtonElement>; onClick: () => void }) {
  return (
    <Button
      ref={ref}
      onClick={onClick}
      aria-label="Close"
      block
      size="icon"
      variant="close"
      className="shrink-0 relative overflow-hidden p-1.5"
    >
      {/* Colours: Button's `close` states. */}
      {({ color }) => (
        <HugeiconsIcon icon={Cancel01Icon} size={20} color={color} aria-hidden />
      )}
    </Button>
  )
}
