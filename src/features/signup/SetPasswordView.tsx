'use client'

import React, { useEffect, useState } from 'react'
import { SUPPORT_ROUTE, signUpCopy } from '@/config/copy/onboarding'
import {
  type SetPasswordSession,
  adoptSetPasswordLink,
  originQuery,
  signUpHref,
  signUpSession,
} from './signupSession'
import { useRouter, useSearchParams } from 'next/navigation'

import { AuthAlert } from '@/components/bhutanndi/ui/AuthAlert'
import { Button } from '@/components/ui/button'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import Link from 'next/link'
import { SignUpFrame } from './SignUpFrame'
import UserInfoForm from '@/features/components/UserInfoForm'
import { classifyNewLinkFailure } from './signupContract'
import { isBhutanndiTheme } from '@/lib/active-theme'
import { requestSetPasswordLink } from './signupApi'

type Phase =
  | 'loading'
  | 'form'
  | 'expired'
  | 'linkSent'
  | 'invalid'
  /** Confirmed address, but no token to set a password with. */
  | 'stuck'

const copy = signUpCopy.setPassword

/**
 * SCR-ONB-04 — Set your password (FLOW-ONB-01 step 6).
 *
 * The set-password token arrives one of two ways: from SCR-ONB-03, which
 * keeps it in sessionStorage, or on an emailed link (a new link after
 * ONB-01/E9, or an invitee's link under FLOW-ONB-02 S12). A token in the URL
 * is moved into sessionStorage and stripped from the address bar at once.
 */
export function SetPasswordView(): React.JSX.Element {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [phase, setPhase] = useState<Phase>('loading')
  const [session, setSession] = useState<SetPasswordSession | null>(null)
  const [sending, setSending] = useState(false)
  const [sendFailed, setSendFailed] = useState(false)

  useEffect(() => {
    const origin = adoptSetPasswordLink(searchParams)
    if (origin) {
      // Take the token out of the address bar and history before anything else.
      router.replace(`/sign-up/password${originQuery(origin)}`)
      return
    }

    const stored = signUpSession.readSetPassword()
    if (!stored || (!stored.token && !stored.email)) {
      setPhase('invalid')
      return
    }
    setSession(stored)
    setPhase('form')
  }, [searchParams, router])

  const signUpPath = (): string => {
    if (!session) {
      return '/sign-up'
    }
    return signUpHref(session, session.email)
  }

  // The token is no use any more: forget it and begin again.
  const startAgain = (): void => {
    signUpSession.clearSetPassword()
    router.push(signUpPath())
  }

  // "Change it": the token is kept, because it is the only copy and the link
  // it came from can't be opened twice. It is replaced when another address
  // is confirmed, and is picked up again if the same address is.
  const changeAddress = (): void => {
    router.push(signUpPath())
  }

  const sendNewLink = async (): Promise<void> => {
    if (!session?.token) {
      setPhase('invalid')
      return
    }
    setSending(true)
    setSendFailed(false)
    const result = await requestSetPasswordLink(session.token)
    setSending(false)
    if (result.ok) {
      signUpSession.clearSetPassword()
      setPhase('linkSent')
    } else if (classifyNewLinkFailure(result.failure) === 'invalid') {
      // The token is unknown or already used: there is no address to send to.
      signUpSession.clearSetPassword()
      setPhase('invalid')
    } else {
      setSendFailed(true)
    }
  }

  const bhutanndi = isBhutanndiTheme()
  const bodyClass = bhutanndi
    ? 'text-bhutanndi-muted relative z-[4] m-0 text-center text-[14px] leading-[1.6]'
    : 'text-muted-foreground text-center text-sm leading-relaxed'

  const action = (
    label: string,
    onClick: () => void,
    disabled = false,
  ): React.JSX.Element => {
    if (bhutanndi) {
      return (
        <GradientButton
          type="button"
          block
          onClick={onClick}
          disabled={disabled}
        >
          {label}
        </GradientButton>
      )
    }
    return (
      <Button
        type="button"
        className="w-full"
        onClick={onClick}
        disabled={disabled}
      >
        {label}
      </Button>
    )
  }

  if (phase === 'expired') {
    return (
      <SignUpFrame heading={copy.expiredHeading} rail="password">
        <div className="relative z-[4] flex flex-col gap-5" aria-live="polite">
          {sendFailed ? (
            bhutanndi ? (
              <AuthAlert
                variant="danger"
                message={copy.newLinkFailed}
                onDismiss={() => setSendFailed(false)}
              />
            ) : (
              <p role="alert" className="text-destructive text-center text-sm">
                {copy.newLinkFailed}
              </p>
            )
          ) : null}
          <p className={bodyClass}>{copy.expiredBody}</p>
          {action(
            sending ? copy.sendingNewLink : copy.sendNewLink,
            () => void sendNewLink(),
            sending,
          )}
        </div>
      </SignUpFrame>
    )
  }

  if (phase === 'linkSent') {
    return (
      <SignUpFrame heading={copy.newLinkSentHeading} rail="password">
        <p className={bodyClass} role="status">
          {copy.newLinkSentBody}
        </p>
      </SignUpFrame>
    )
  }

  if (phase === 'stuck') {
    return (
      <SignUpFrame heading={copy.stuckHeading} rail="password">
        <div className="relative z-[4] flex flex-col gap-5">
          <p className={bodyClass}>{copy.stuckBody}</p>
          <Link
            href={SUPPORT_ROUTE}
            className={
              bhutanndi
                ? 'ndi-plainlink text-bhutanndi-accent text-center font-medium'
                : 'url-link text-center font-medium hover:underline'
            }
          >
            {copy.contactSupport}
          </Link>
        </div>
      </SignUpFrame>
    )
  }

  if (phase === 'invalid') {
    return (
      <SignUpFrame heading={copy.invalidHeading} rail="password">
        <div className="relative z-[4] flex flex-col gap-5">
          {action(copy.startAgain, startAgain)}
        </div>
      </SignUpFrame>
    )
  }

  return (
    <SignUpFrame
      heading={copy.heading}
      subheading={copy.subheading}
      rail="password"
      step={2}
    >
      {phase === 'form' && session ? (
        <UserInfoForm
          email={session.email}
          setPasswordToken={session.token}
          origin={session}
          onTokenExpired={() => setPhase('expired')}
          onTokenInvalid={() => {
            // With no token at all, "start again" would only come back here.
            const noToken = !session.token
            signUpSession.clearSetPassword()
            setPhase(noToken ? 'stuck' : 'invalid')
          }}
          onChangeEmail={session.invitationId ? undefined : changeAddress}
        />
      ) : null}
    </SignUpFrame>
  )
}
