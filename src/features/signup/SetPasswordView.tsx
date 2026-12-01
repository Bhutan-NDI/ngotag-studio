'use client'

import React, { useEffect, useState } from 'react'
import {
  type SetPasswordSession,
  originQuery,
  pickOrigin,
  signUpSession,
} from './signupSession'
import { useRouter, useSearchParams } from 'next/navigation'

import { AuthAlert } from '@/components/bhutanndi/ui/AuthAlert'
import { Button } from '@/components/ui/button'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { SET_PASSWORD_LINK_TOKEN_PARAM } from './signupContract'
import { SignUpFrame } from './SignUpFrame'
import UserInfoForm from '@/features/components/UserInfoForm'
import { isBhutanndiTheme } from '@/lib/active-theme'
import { requestSetPasswordLink } from './signupApi'
import { signUpCopy } from '@/config/copy/onboarding'

type Phase = 'loading' | 'form' | 'expired' | 'linkSent' | 'invalid'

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
    const urlToken = searchParams.get(SET_PASSWORD_LINK_TOKEN_PARAM)
    const origin = pickOrigin(searchParams)

    if (urlToken) {
      const stored = signUpSession.readSetPassword()
      signUpSession.writeSetPassword({
        email: searchParams.get('email') ?? stored?.email ?? null,
        token: urlToken,
        ...origin,
      })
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

  const startAgain = (): void => {
    signUpSession.clearSetPassword()
    router.push(`/sign-up${session ? originQuery(session) : ''}`)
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
            signUpSession.clearSetPassword()
            setPhase('invalid')
          }}
          onChangeEmail={startAgain}
        />
      ) : null}
    </SignUpFrame>
  )
}
