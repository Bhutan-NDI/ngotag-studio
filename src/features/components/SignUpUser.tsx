'use client'

import React, { useEffect, useState } from 'react'
import {
  isInvitationReturn,
  signUpSession,
} from '@/features/signup/signupSession'

import EmailVerificationForm from './EmailVerificationForm'
import Link from 'next/link'
import { SignUpFrame } from '@/features/signup/SignUpFrame'
import { isBhutanndiTheme } from '@/lib/active-theme'
import { signUpCopy } from '@/config/copy/onboarding'
import { useLinkEmail } from '@/features/signup/useLinkEmail'
import { useSearchParams } from 'next/navigation'
import { withEmail } from '@/features/signup/emailFromLink'

interface SignUpUserProps {
  invitationVerified?: boolean
  /** The platform refused the sign-up because public sign-up is off. */
  onSignUpDisabled?: () => void
}

const copy = signUpCopy.signUp

/**
 * SCR-ONB-01 — Sign up. The address only; the password comes after the
 * address is confirmed, on /sign-up/password (SCR-ONB-04).
 */
export default function SignUpUser({
  invitationVerified,
  onSignUpDisabled,
}: SignUpUserProps): React.JSX.Element {
  const searchParam = useSearchParams()
  const userEmail = searchParam.get('email')
  // From an invitation page the address comes after the # instead.
  const linkEmail = useLinkEmail()
  const redirectTo = searchParam.get('redirectTo')
  const clientAlias = searchParam.get('clientAlias')

  // "Wrong address? Change it" on SCR-ONB-02 comes back here: prefill the
  // address that was used, without putting it in the URL.
  const [rememberedEmail, setRememberedEmail] = useState('')
  useEffect(() => {
    if (!userEmail) {
      setRememberedEmail(signUpSession.readPending()?.email ?? '')
    }
  }, [userEmail])

  // "Already have an account?" keeps where the person was headed: the
  // marketplace round-trip (with its client), or back to their invitation.
  let signInUrl = '/sign-in'
  if (redirectTo && clientAlias) {
    signInUrl = `/sign-in?redirectTo=${encodeURIComponent(redirectTo)}&clientAlias=${clientAlias}`
  } else if (isInvitationReturn(redirectTo)) {
    signInUrl = withEmail(
      `/sign-in?redirectTo=${encodeURIComponent(redirectTo ?? '')}`,
      userEmail ?? linkEmail,
    )
  }

  // Returning from marketplace landing means the user has a purchase token —
  // show the sign-up form. Otherwise SignUpViewPage already handled the gate.
  const cameFromMarketplace = (redirectTo ?? '').includes(
    '/marketplace/landing',
  )
  const marketplaceRequired =
    process.env.NEXT_PUBLIC_MARKETPLACE_REQUIRED === 'true'

  const emailLocked =
    (cameFromMarketplace || Boolean(invitationVerified)) && Boolean(userEmail)

  return (
    <SignUpFrame
      heading={copy.heading}
      rail="email"
      step={1}
      showFreePlanNotice={!marketplaceRequired}
    >
      <EmailVerificationForm
        email={userEmail ?? (linkEmail || rememberedEmail)}
        locked={emailLocked}
        onSignUpDisabled={onSignUpDisabled}
      />

      <p
        className={
          isBhutanndiTheme()
            ? 'text-bhutanndi-muted relative z-[4] m-0 mt-5 text-center text-[13.5px]'
            : 'text-muted-foreground mt-4 text-center text-sm'
        }
      >
        {copy.alreadyHaveAccount}{' '}
        <Link
          href={signInUrl}
          className={
            isBhutanndiTheme()
              ? 'ndi-plainlink text-bhutanndi-accent font-medium'
              : 'url-link hover:underline'
          }
        >
          {copy.signIn}
        </Link>
      </p>
    </SignUpFrame>
  )
}
