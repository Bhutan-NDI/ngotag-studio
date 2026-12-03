'use client'

import { type PendingSignUp, originQuery, signUpSession } from './signupSession'
import React, { useEffect, useState } from 'react'
import { SUPPORT_ROUTE, signUpCopy } from '@/config/copy/onboarding'

import { Icon } from '@/components/bhutanndi/ui/icons'
import Link from 'next/link'
import { SignUpFrame } from './SignUpFrame'
import { isBhutanndiTheme } from '@/lib/active-theme'

const copy = signUpCopy.checkEmail

/**
 * SCR-ONB-02 — Check your email. Holds the person across the wait for the
 * verification link (FLOW-ONB-01 step 3), shows the address in full so it can
 * be checked, and says the page can be closed.
 *
 * First release (FLOW-ONB-01 §1.1): no resend control and no expiry note —
 * a lost email goes to support, who clear the unverified record.
 */
export function CheckEmailView(): React.JSX.Element {
  // Read after mount: sessionStorage doesn't exist on the server.
  const [pending, setPending] = useState<PendingSignUp | null>(null)
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => {
    setPending(signUpSession.readPending())
    setHydrated(true)
  }, [])

  const bhutanndi = isBhutanndiTheme()
  const linkClass = bhutanndi
    ? 'ndi-plainlink text-bhutanndi-accent font-medium'
    : 'url-link font-medium hover:underline'
  const bodyClass = bhutanndi
    ? 'text-bhutanndi-muted m-0 text-[14px] leading-[1.6]'
    : 'text-muted-foreground text-sm leading-relaxed'
  const strongClass = bhutanndi
    ? 'text-bhutanndi-strong font-medium break-all'
    : 'text-foreground font-medium break-all'

  const changeHref = `/sign-up${pending ? originQuery(pending) : ''}`

  return (
    <SignUpFrame heading={copy.heading} rail="email" step={1}>
      <div
        className={`relative z-[4] flex flex-col gap-4 ${hydrated ? '' : 'invisible'}`}
        aria-live="polite"
      >
        {bhutanndi ? (
          <span
            aria-hidden="true"
            className="border-bhutanndi-grid text-bhutanndi-accent inline-flex h-12 w-12 items-center justify-center self-center rounded-2xl border bg-[var(--bhutanndi-mint-04)]"
          >
            <Icon name="mail" size={22} strokeWidth={1.8} />
          </span>
        ) : null}

        <p className={bodyClass}>
          {pending?.email ? (
            <>
              {copy.bodyBeforeAddress}{' '}
              <span className={strongClass}>{pending.email}</span>.{' '}
              {copy.bodyAfterAddress}
            </>
          ) : (
            copy.bodyNoAddress
          )}
        </p>

        <p className={bodyClass}>{copy.closeNote}</p>

        <div
          className={
            bhutanndi
              ? 'border-bhutanndi-grid flex flex-col gap-2 rounded-xl border bg-[var(--bhutanndi-fill-sunk)] px-4 py-3.5 text-[13px]'
              : 'flex flex-col gap-2 rounded-md border p-4 text-sm'
          }
        >
          {pending?.locked ? null : (
            <p className="m-0">
              <span className={bhutanndi ? 'text-bhutanndi-muted' : ''}>
                {copy.wrongAddress}
              </span>{' '}
              <Link href={changeHref} className={linkClass}>
                {copy.changeIt}
              </Link>
            </p>
          )}
          <p className="m-0">
            <span className={bhutanndi ? 'text-bhutanndi-muted' : ''}>
              {copy.didNotArrive}
            </span>{' '}
            <Link href={SUPPORT_ROUTE} className={linkClass}>
              {copy.contactSupport}
            </Link>
          </p>
        </div>

        <p
          className={
            bhutanndi
              ? 'text-bhutanndi-muted m-0 mt-1 text-center text-[13.5px]'
              : 'text-muted-foreground mt-2 text-center text-sm'
          }
        >
          {copy.alreadyHaveAccount}{' '}
          <Link href="/sign-in" className={linkClass}>
            {copy.signIn}
          </Link>
        </p>
      </div>
    </SignUpFrame>
  )
}
