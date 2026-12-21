'use client'

import { useRef, useState, type FormEvent } from 'react'
import { m, AnimatePresence } from 'motion/react'
import { GATE_EXIT, GATE_HOLD_MS, GATE_RISE, GATE_SHAKE, GATE_SWAP, GATE_SWAP_SCALE, GATE_TICK, GATE_TICK_SCALE, INSTANT, SHAKE_X, SHIFT_20, SPRING_POP } from '@/constants/animations'
import { useInertOthers } from '@/hooks/useInertOthers'
import { holdSpinner, useShowSpinner } from '@/hooks/useShowSpinner'
import BlackHole from '@/components/backgrounds/BlackHole'
import FloatingNav from '@/components/nav/FloatingNav'
import SilentErrorBoundary from '@/components/errors/SilentErrorBoundary'
import { FloatingLabelInput } from '@/components/auth/FloatingLabelInput'
import Button from '@/components/buttons/Button'

const SESSION_KEY = 'cs_unlocked'

type GateStatus = 'idle' | 'checking' | 'error' | 'success' | 'ratelimited'

// A network or server error is 'failed': it reads as a wrong try, but the
// password stays.
async function check(password: string): Promise<'success' | 'wrong' | 'ratelimited' | 'failed'> {
  try {
    const res = await fetch('/api/unlock', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ password }),
    })
    if (res.status === 429) return 'ratelimited'
    return (await res.json()).success ? 'success' : 'wrong'
  } catch {
    return 'failed'
  }
}

export default function PasswordGate() {
  // Read sessionStorage synchronously via lazy initializer — runs once on
  // mount (client only), so no hydration mismatch and no visible flash.
  const [unlocked, setUnlocked] = useState(() => {
    if (typeof window === 'undefined') return false
    return sessionStorage.getItem(SESSION_KEY) === '1'
  })
  const [password,  setPassword]  = useState('')
  const [status,    setStatus]    = useState<GateStatus>('idle') // idle | checking | error | success
  const [showPass,  setShowPass]  = useState(false)
  // Sync guard: status alone can't block a second submit before the next paint.
  const busyRef = useRef(false)
  const gateRef = useRef<HTMLDivElement>(null)

  // While locked, everything outside the gate is inert, so Tab and screen
  // readers can't reach the case study behind it. Unlocking releases it as
  // the gate starts to fade out.
  useInertOthers(gateRef, !unlocked)

  // "Checking…" shows only once the check has taken a moment, then stays long
  // enough to be read (design.md › Motion rules).
  const checking = useShowSpinner(status === 'checking')

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!password.trim() || busyRef.current) return
    busyRef.current = true
    setStatus('checking')
    // The answer waits until a "Checking…" that showed has been read.
    const answer = await holdSpinner(check(password))
    if (answer === 'success') {
      sessionStorage.setItem(SESSION_KEY, '1')
      setStatus('success')
      setTimeout(() => setUnlocked(true), GATE_HOLD_MS)
      // Stays busy after success, so Enter can't fire again during the exit delay.
      return
    }
    busyRef.current = false
    setStatus(answer === 'ratelimited' ? 'ratelimited' : 'error')
    if (answer === 'wrong') setPassword('')
  }

  return (
    <AnimatePresence>
      {!unlocked && (
        <m.div
          key="gate"
          ref={gateRef}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: GATE_EXIT }}
          className="fixed inset-0 z-gate overflow-hidden bg-background"
        >
          <BlackHole />
          <SilentErrorBoundary><FloatingNav /></SilentErrorBoundary>

          <m.div
            data-hero-text
            initial={{ opacity: 0, y: SHIFT_20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={GATE_RISE}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center w-floating max-w-110 text-center"
          >
            {/* Lock icon */}
            <m.div
              animate={
                status === 'error'
                  ? { x: SHAKE_X }
                  : { x: 0 }
              }
              transition={GATE_SHAKE}
            >
              <AnimatePresence mode="wait">
                {status === 'success' ? (
                  <m.svg
                    key="check"
                    width="32" height="32" viewBox="0 0 24 24" fill="none"
                    initial={{ scale: GATE_TICK_SCALE, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: GATE_SWAP_SCALE, opacity: 0 }}
                    transition={SPRING_POP}
                    aria-hidden="true"
                  >
                    <m.path
                      d="M5 13l4 4L19 7"
                      stroke="var(--color-success)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={GATE_TICK}
                    />
                  </m.svg>
                ) : (
                  <m.svg
                    key={status === 'error' ? 'lock-error' : 'lock'}
                    width="32" height="32" viewBox="0 0 24 24"
                    initial={{ scale: GATE_SWAP_SCALE, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: GATE_SWAP_SCALE, opacity: 0 }}
                    transition={GATE_SWAP}
                    aria-hidden="true"
                  >
                    <m.rect
                      x="3" y="11" width="18" height="11" rx="3"
                      animate={{ fill: status === 'error' ? 'var(--color-destructive)' : 'var(--color-muted-foreground)' }}
                      transition={GATE_SWAP}
                    />
                    <m.path
                      d="M7 11V7a5 5 0 0 1 10 0v4"
                      fill="none" strokeWidth="2.5" strokeLinecap="round"
                      animate={{ stroke: status === 'error' ? 'var(--color-destructive)' : 'var(--color-muted-foreground)' }}
                      transition={GATE_SWAP}
                    />
                    <circle cx="12" cy="16.5" r="1.5" fill="var(--color-background)" />
                  </m.svg>
                )}
              </AnimatePresence>
            </m.div>

            {/* Heading */}
            <h1 id="password-gate-heading" className="text-intro text-foreground mt-3 [text-indent:0.03em]">
              This one&apos;s locked.
            </h1>

            {/* Form */}
            <form onSubmit={handleSubmit} aria-labelledby="password-gate-heading" className="flex flex-col gap-4 w-full mt-3" noValidate>
              <div className="flex flex-col gap-2 text-left">
                <FloatingLabelInput
                  id="cs-password"
                  label="Got the password?"
                  name="password"
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setStatus('idle') }}
                  autoComplete="off"
                  hasError={status === 'error'}
                  errorId="cs-password-error"
                  rightSlot={
                    <m.button
                      type="button"
                      onClick={() => setShowPass(v => !v)}
                      // A toggle keeps one name; aria-pressed says whether it's on.
                      aria-label="Show password"
                      aria-pressed={showPass}
                      // An 18px icon in a 24px button (WCAG 2.2's smallest target) that takes
                      // no more room than the icon. The ::after reaches 10px past each side
                      // for a 44px tap area, into the 44px the field keeps clear (pr-11).
                      className="relative -m-0.75 p-0.75 text-muted-foreground after:absolute after:-inset-2.5"
                      whileHover={{ color: 'var(--color-foreground)' }}
                      // Hover is instant, like the other icon buttons (hover restraint, design.md).
                      transition={INSTANT}
                    >
                      {showPass ? (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                          <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                          <line x1="1" y1="1" x2="23" y2="23" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                        </svg>
                      ) : (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                          <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2"/>
                        </svg>
                      )}
                    </m.button>
                  }
                />
                <div role="alert" aria-atomic="true">
                  {status === 'error' && (
                    <p id="cs-password-error" className="text-form-error text-destructive">
                      Incorrect password. Try again.
                    </p>
                  )}
                  {status === 'ratelimited' && (
                    <p id="cs-password-error" className="text-form-error text-destructive">
                      Too many attempts — please wait before trying again.
                    </p>
                  )}
                </div>
              </div>

              <Button
                type="submit"
                disabled={checking || status === 'success' || status === 'ratelimited'}
                aria-busy={status === 'checking'}
                press="scale"
                block
                variant="sweep"
                className="w-full btn-label disabled:opacity-50 disabled:pointer-events-none"
              >
                {checking ? 'Checking…' : 'Unlock case study'}
              </Button>
            </form>

          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  )
}
