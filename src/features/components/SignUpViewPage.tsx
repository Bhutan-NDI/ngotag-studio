'use client'
/* eslint-disable sort-imports */

import React, { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import Loader from '@/components/Loader'
import SignUpUser from './SignUpUser'
import { SubscribeRequired } from '@/components/Marketplace/SubscribeRequired'
import { SET_PASSWORD_LINK_TOKEN_PARAM } from '@/features/signup/signupContract'
import {
  adoptSetPasswordLink,
  isInvitationReturn,
  originQuery,
} from '@/features/signup/signupSession'
import { SignUpClosed } from '@/features/signup/SignUpClosed'
import { signUpClosedFor } from '@/features/signup/signUpAvailability'
import { useRouter, useSearchParams } from 'next/navigation'
import { verifyInvitationPending } from '@/app/api/Invitation'

type GateStatus = 'loading' | 'valid' | 'invalid' | 'error'

export default function SignInPage(): React.JSX.Element {
  const router = useRouter()
  const searchParams = useSearchParams()
  // An emailed set-password link lands here (`/sign-up?…&setPasswordToken=…`):
  // hand the token to the set-password page and take it out of the address.
  const hasLinkToken = Boolean(searchParams.get(SET_PASSWORD_LINK_TOKEN_PARAM))
  const redirectTo = searchParams.get('redirectTo') ?? ''
  const invitationId = searchParams.get('invitationId')
  const email = searchParams.get('email') ?? ''
  const cameFromMarketplace = redirectTo.includes('/marketplace/landing')
  // An agency or administrator invitee comes back to their invitation: no
  // subscription is expected of them.
  const cameFromInvitation = isInvitationReturn(redirectTo)
  const marketplaceRequired =
    process.env.NEXT_PUBLIC_MARKETPLACE_REQUIRED === 'true'

  const needsBackendCheck =
    Boolean(invitationId) &&
    Boolean(email) &&
    marketplaceRequired &&
    !cameFromMarketplace

  const [status, setStatus] = useState<GateStatus>(
    needsBackendCheck ? 'loading' : 'invalid',
  )
  const [retryCount, setRetryCount] = useState(0)
  // The platform turned a sign-up away because public sign-up is off, though
  // Studio's own setting says it is on: show the same invitation-only state.
  const [platformClosed, setPlatformClosed] = useState(false)
  const signUpClosed =
    platformClosed || signUpClosedFor({ redirectTo, invitationId })

  useEffect(() => {
    const origin = adoptSetPasswordLink(searchParams)
    if (origin) {
      router.replace(`/sign-up/password${originQuery(origin)}`)
    }
  }, [searchParams, router])

  useEffect(() => {
    if (
      hasLinkToken ||
      !invitationId ||
      !email ||
      !marketplaceRequired ||
      cameFromMarketplace
    ) {
      return
    }
    let cancelled = false
    setStatus('loading')
    verifyInvitationPending(invitationId, email).then(({ valid, error }) => {
      if (cancelled) {
        return
      }
      setStatus(error ? 'error' : valid ? 'valid' : 'invalid')
    })
    return () => {
      cancelled = true
    }
  }, [
    invitationId,
    email,
    marketplaceRequired,
    cameFromMarketplace,
    retryCount,
    hasLinkToken,
  ])

  if (hasLinkToken || status === 'loading') {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Loader isExpand={false} />
      </div>
    )
  }

  // Public sign-up is off and this is not an invitee. The route still loads,
  // and says why, instead of a form that would be refused.
  if (signUpClosed) {
    return <SignUpClosed />
  }

  if (status === 'error') {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4">
        <p className="text-muted-foreground text-sm">
          Unable to verify your invitation. Please try again.
        </p>
        <Button variant="outline" onClick={() => setRetryCount((c) => c + 1)}>
          Retry
        </Button>
      </div>
    )
  }

  // Full-page subscribe gate — rendered standalone so the absolute logo overlay
  // and h-screen scroll wrapper from the normal sign-up layout don't interfere.
  // Invited users bypass the gate — their org already has a subscription.
  if (
    marketplaceRequired &&
    !cameFromMarketplace &&
    !cameFromInvitation &&
    status !== 'valid'
  ) {
    return (
      <SubscribeRequired
        fullPage
        title="Subscribe to get started"
        description="PHENIX ID is available through the Microsoft commercial marketplace. Subscribe on Microsoft to get started — after purchase you'll be brought back here to create your account."
      />
    )
  }

  // Page chrome (logo, backdrop, step rail) comes from SignUpFrame, mounted
  // inside SignUpUser, for every theme.
  return (
    <SignUpUser
      invitationVerified={status === 'valid'}
      onSignUpDisabled={() => setPlatformClosed(true)}
    />
  )
}
