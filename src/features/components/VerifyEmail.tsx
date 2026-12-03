'use client'

import {
  ArrowRight,
  CheckCircle,
  Loader2,
  RefreshCw,
  XCircle,
} from 'lucide-react'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { SUPPORT_ROUTE, signUpCopy } from '@/config/copy/onboarding'
import {
  originQuery,
  pickOrigin,
  signUpHref,
  signUpSession,
} from '@/features/signup/signupSession'
import { useRouter, useSearchParams } from 'next/navigation'

import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { classifyVerifyFailure } from '@/features/signup/signupContract'
import { isBhutanndiTheme } from '@/lib/active-theme'
import { validEmail } from '@/utils/TextTransform'
import { verifyEmailLink } from '@/features/signup/signupApi'

type Outcome = 'checking' | 'confirmed' | 'used' | 'invalid' | 'offline'

const copy = signUpCopy.linkOutcome

/**
 * SCR-ONB-03 — Link outcome. Opens the verification link (FLOW-ONB-01 steps
 * 4–5) and, on success, continues straight to SCR-ONB-04 with the
 * set-password token the platform issues. No email address is shown: anyone
 * holding the link can reach this page.
 */
export default function VerifyEmailPage(): React.JSX.Element {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [outcome, setOutcome] = useState<Outcome>('checking')
  const startedRef = useRef(false)

  const origin = pickOrigin(searchParams)
  const passwordHref = `/sign-up/password${originQuery(origin)}`

  const verify = useCallback(async (): Promise<void> => {
    const verificationCode = searchParams.get('verificationCode') || ''
    const email = validEmail(searchParams.get('email') || '')

    if (!verificationCode || !email) {
      setOutcome('invalid')
      return
    }

    setOutcome('checking')
    const result = await verifyEmailLink({ verificationCode, email })
    if (!result.ok) {
      setOutcome(classifyVerifyFailure(result.failure))
      return
    }

    signUpSession.clearPending()
    signUpSession.writeSetPassword({
      email,
      token: result.value.setPasswordToken,
      ...pickOrigin(searchParams),
    })
    setOutcome('confirmed')
    router.replace(passwordHref)
  }, [searchParams, router, passwordHref])

  useEffect(() => {
    if (startedRef.current) {
      return
    }
    startedRef.current = true
    void verify()
  }, [verify])

  const icon = {
    checking: (
      <Loader2
        aria-hidden="true"
        className="text-muted-foreground h-16 w-16 animate-spin"
      />
    ),
    confirmed: (
      <CheckCircle
        aria-hidden="true"
        className="h-16 w-16 text-[var(--color-green)]"
        strokeWidth={1.5}
      />
    ),
    used: (
      <XCircle
        aria-hidden="true"
        className="text-muted-foreground h-16 w-16"
        strokeWidth={1.5}
      />
    ),
    invalid: (
      <XCircle
        aria-hidden="true"
        className="text-destructive h-16 w-16"
        strokeWidth={1.5}
      />
    ),
    offline: (
      <RefreshCw
        aria-hidden="true"
        className="text-muted-foreground h-16 w-16"
        strokeWidth={1.5}
      />
    ),
  }[outcome]

  const text = {
    checking: { heading: copy.checkingHeading, body: copy.checkingBody },
    confirmed: { heading: copy.confirmedHeading, body: copy.confirmedBody },
    used: { heading: copy.usedHeading, body: copy.usedBody },
    invalid: { heading: copy.invalidHeading, body: copy.invalidBody },
    offline: { heading: copy.offlineHeading, body: copy.offlineBody },
  }[outcome]

  const buttonClass =
    'flex w-full items-center justify-center gap-2 rounded-md px-5 py-2.5 font-medium'

  return (
    <div
      className={`flex items-center justify-center overflow-y-auto p-4 ${
        isBhutanndiTheme()
          ? 'min-h-full'
          : 'h-dvh bg-[image:var(--card-gradient)]'
      }`}
    >
      <div className="bg-card border-border w-full max-w-md overflow-hidden rounded-xl border p-8 shadow-xl">
        <div className="space-y-6 text-center" role="status" aria-live="polite">
          <div className="flex justify-center">{icon}</div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold">{text.heading}</h1>
            <p className="text-muted-foreground">{text.body}</p>
          </div>

          {outcome === 'confirmed' ? (
            <Button asChild className={buttonClass}>
              <Link href={passwordHref}>
                {copy.continue}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          ) : null}

          {outcome === 'used' ? (
            <div className="flex flex-col gap-3">
              <Button asChild className={buttonClass}>
                <Link href="/sign-in">
                  {copy.signIn}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" className={buttonClass}>
                <Link
                  href={signUpHref(
                    origin,
                    validEmail(searchParams.get('email') || ''),
                  )}
                >
                  {copy.startAgain}
                </Link>
              </Button>
              <Button asChild variant="outline" className={buttonClass}>
                <Link href={SUPPORT_ROUTE}>{copy.contactSupport}</Link>
              </Button>
            </div>
          ) : null}

          {outcome === 'invalid' ? (
            <div className="flex flex-col gap-3">
              <Button asChild className={buttonClass}>
                <Link href={SUPPORT_ROUTE}>{copy.contactSupport}</Link>
              </Button>
              <Button asChild variant="outline" className={buttonClass}>
                <Link
                  href={signUpHref(
                    origin,
                    validEmail(searchParams.get('email') || ''),
                  )}
                >
                  {copy.startAgain}
                </Link>
              </Button>
            </div>
          ) : null}

          {outcome === 'offline' ? (
            <Button onClick={() => void verify()} className={buttonClass}>
              {copy.retry}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
