'use client'

import { SUPPORT_ROUTE, signUpCopy } from '@/config/copy/onboarding'

import { Icon } from '@/components/bhutanndi/ui/icons'
import Link from 'next/link'
import React from 'react'
import { SignUpFrame } from './SignUpFrame'
import { isBhutanndiTheme } from '@/lib/active-theme'

const copy = signUpCopy.signUpClosed

/**
 * SCR-ONB-01, "Disabled / no permission": public sign-up is off. The route
 * still loads (people have the address), says that access is by invitation
 * and how to ask for one, and offers Sign in. Someone who came from an
 * invitation never sees this (FLOW-ONB-02 A1).
 */
export function SignUpClosed(): React.JSX.Element {
  const bhutanndi = isBhutanndiTheme()
  const linkClass = bhutanndi
    ? 'ndi-plainlink text-bhutanndi-accent font-medium'
    : 'url-link font-medium hover:underline'
  const bodyClass = bhutanndi
    ? 'text-bhutanndi-muted m-0 text-[14px] leading-[1.6]'
    : 'text-muted-foreground text-sm leading-relaxed'

  return (
    <SignUpFrame heading={copy.heading} rail="email">
      <div className="relative z-[4] flex flex-col gap-4">
        {bhutanndi ? (
          <span
            aria-hidden="true"
            className="border-bhutanndi-grid text-bhutanndi-accent inline-flex h-12 w-12 items-center justify-center self-center rounded-2xl border bg-[var(--bhutanndi-mint-04)]"
          >
            <Icon name="shieldCheck" size={22} strokeWidth={1.8} />
          </span>
        ) : null}

        <p className={bodyClass}>{copy.body}</p>

        <p className={bodyClass}>
          {copy.request}{' '}
          <Link href={SUPPORT_ROUTE} className={linkClass}>
            {copy.contactSupport}
          </Link>
        </p>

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
