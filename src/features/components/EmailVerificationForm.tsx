'use client'

import * as Yup from 'yup'

import {
  type ApiFailure,
  nextStepForVerifiedAddress,
} from '@/features/signup/signupContract'
import { Formik, Form as FormikForm } from 'formik'
import React, { useEffect, useRef, useState } from 'react'
import {
  arrivedFromInvitation,
  showsInvitationOnlyFor,
} from '@/features/signup/signUpAvailability'
import {
  checkAddress,
  sendVerificationEmail,
} from '@/features/signup/signupApi'
import {
  originQuery,
  pickOrigin,
  signInForExistingAccount,
  signUpSession,
} from '@/features/signup/signupSession'
import { useRouter, useSearchParams } from 'next/navigation'

import { AlertComponent } from '@/components/AlertComponent'
import { BhutanndiSignupEmailCard } from '@/components/bhutanndi/auth/BhutanndiSignupEmailCard'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PASSWORD_SYMBOLS } from '@/config/passwordRules'
import { emailRegex } from '@/config/CommonConstant'
import { isBhutanndiTheme } from '@/lib/active-theme'
import { signUpCopy } from '@/config/copy/onboarding'

interface StepEmailProps {
  readonly email: string
  // When true the email is fixed (e.g. the Microsoft Marketplace purchaser email):
  // the field is read-only and the next step is resolved automatically on mount.
  readonly locked?: boolean
  // The platform refused because public sign-up is off: the page swaps to the
  // invitation-only state instead of showing a bare error.
  readonly onSignUpDisabled?: () => void
}

const copy = signUpCopy.signUp

const validationSchema = Yup.object().shape({
  email: Yup.string()
    .required(copy.emailRequired)
    .email(copy.emailInvalid)
    .matches(emailRegex, copy.emailInvalid),
})

/**
 * SCR-ONB-01 — Sign up. Collects the address and starts verification
 * (FLOW-ONB-01 steps 1–3), then hands over to SCR-ONB-02 on its own page.
 */
export default function EmailVerificationForm({
  email,
  locked = false,
  onSignUpDisabled,
}: StepEmailProps): React.ReactElement {
  const [busy, setBusy] = useState(false)
  const [addFailure, setAddFailure] = useState<string | null>(null)
  const autoSentRef = useRef(false)
  // ONB-01/A1: the invitee's address that turned out to have an account.
  const [existingAccount, setExistingAccount] = useState<string | null>(null)

  const router = useRouter()
  const searchParams = useSearchParams()
  const origin = pickOrigin(searchParams)

  const failureMessage = (failure: ApiFailure): string => {
    if (failure.kind === 'network') {
      return copy.notSent
    }
    return failure.message || copy.genericFailure
  }

  // An invitee is never shown the invitation-only state, whatever the
  // platform says: their own message stays.
  const showFailure = (failure: ApiFailure): void => {
    if (onSignUpDisabled && showsInvitationOnlyFor(failure, origin)) {
      onSignUpDisabled()
      return
    }
    setAddFailure(failureMessage(failure))
  }

  // On to sign-in, keeping the way back (the marketplace redirectTo + clientAlias,
  // or the invitation), instead of dead-ending on an error or a redundant signup.
  const redirectToSignIn = (emailValue: string): void => {
    router.push(signInForExistingAccount(emailValue, origin))
  }

  const goToCheckEmail = (emailValue: string): void => {
    signUpSession.writePending({ email: emailValue, locked, ...origin })
    router.push(`/sign-up/check-email${originQuery(origin)}`)
  }

  const requestLink = (
    emailValue: string,
  ): ReturnType<typeof sendVerificationEmail> =>
    sendVerificationEmail({
      email: emailValue,
      clientAlias: origin.clientAlias || process.env.NEXT_PUBLIC_PLATFORM_NAME,
      redirectTo: origin.redirectTo,
      invitationId: origin.invitationId,
    })

  // "Change it" keeps the token of the address that was just left; typing that
  // same address again must not throw it away.
  const keptTokenFor = (emailValue: string): string | null => {
    const kept = signUpSession.readSetPassword()
    return kept?.token && kept.email?.toLowerCase() === emailValue.toLowerCase()
      ? kept.token
      : null
  }

  const goToSetPassword = (emailValue: string): void => {
    signUpSession.writeSetPassword({
      email: emailValue,
      token: keptTokenFor(emailValue),
      ...origin,
    })
    router.push(`/sign-up/password${originQuery(origin)}`)
  }

  /**
   * The address is already confirmed, so only the password is missing. Without
   * a token to finish with, the platform is asked to email a set-password link;
   * one that doesn't send them yet carries on to the password page as before.
   */
  const continueVerifiedAddress = async (emailValue: string): Promise<void> => {
    if (keptTokenFor(emailValue)) {
      goToSetPassword(emailValue)
      return
    }
    const answer = await requestLink(emailValue)
    const step = nextStepForVerifiedAddress(answer)
    if (step === 'checkEmail') {
      goToCheckEmail(emailValue)
    } else if (step === 'password') {
      goToSetPassword(emailValue)
    } else if (!answer.ok) {
      showFailure(answer.failure)
    }
  }

  const sendLink = async (emailValue: string): Promise<void> => {
    const result = await requestLink(emailValue)
    if (!result.ok) {
      showFailure(result.failure)
      return
    }
    if (result.value.isEmailVerified && !result.value.setPasswordLinkSent) {
      // The platform before set-password tokens: an invitee whose address the
      // invitation already confirmed carries on without one.
      goToSetPassword(emailValue)
      return
    }
    // A verification link, or for an invitee a set-password link, is on its way.
    goToCheckEmail(emailValue)
  }

  const handleContinue = async (emailValue: string): Promise<void> => {
    setBusy(true)
    setAddFailure(null)
    try {
      const status = await checkAddress(emailValue)
      if (!status.ok) {
        showFailure(status.failure)
        return
      }
      const { isEmailVerified, isRegistrationCompleted, userId, message } =
        status.value

      if (isEmailVerified && isRegistrationCompleted) {
        // ONB-01/E1 (first release keeps the platform's message) and A1.
        if (arrivedFromInvitation(origin)) {
          // An invitee is told why before being sent to sign in.
          setExistingAccount(emailValue)
        } else if (origin.redirectTo) {
          redirectToSignIn(emailValue)
        } else {
          setAddFailure(message || copy.genericFailure)
        }
        return
      }
      if (isEmailVerified) {
        await continueVerifiedAddress(emailValue)
        return
      }
      if (userId) {
        // A record exists but is unverified, so a link was already sent. The
        // platform refuses a second one (409) while resend is deferred, so
        // "check your email" is shown again. The one answer that changes this
        // is the platform closing sign-up to an uninvited address: asking
        // again is how Studio finds out, so an old record is not told a link
        // is on its way when none will come. Anything else is as before.
        const again = await requestLink(emailValue)
        if (
          !again.ok &&
          onSignUpDisabled &&
          showsInvitationOnlyFor(again.failure, origin)
        ) {
          onSignUpDisabled()
          return
        }
        goToCheckEmail(emailValue)
        return
      }
      await sendLink(emailValue)
    } finally {
      setBusy(false)
    }
  }

  // For the marketplace path the email is the fixed purchaser address: resolve
  // the next step on mount instead of waiting for a press.
  useEffect(() => {
    if (locked && email && !autoSentRef.current) {
      autoSentRef.current = true
      void handleContinue(email)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locked, email])

  return (
    <Formik
      initialValues={{ email }}
      enableReinitialize
      validationSchema={validationSchema}
      onSubmit={async (values) => {
        await handleContinue(values.email.trim())
      }}
      validateOnChange
      validateOnBlur
    >
      {({ errors, touched, handleChange, handleBlur, values }) => {
        // Editing the address brings the form back.
        const hasAccount = existingAccount === values.email.trim()

        if (isBhutanndiTheme()) {
          return (
            <FormikForm
              noValidate
              className="relative z-[4] flex flex-col gap-[14px]"
            >
              <BhutanndiSignupEmailCard
                email={values.email}
                error={touched.email ? errors.email : undefined}
                onChange={handleChange}
                onBlur={handleBlur}
                locked={locked}
                busy={busy}
                addFailure={addFailure}
                onDismissFailure={() => setAddFailure(null)}
                hasAccount={hasAccount}
                onSignIn={() => redirectToSignIn(values.email.trim())}
              />
            </FormikForm>
          )
        }

        return (
          <FormikForm noValidate className="space-y-4">
            <p
              className="text-muted-foreground text-sm"
              role={hasAccount ? 'status' : undefined}
            >
              {hasAccount ? copy.alreadyHaveAccountForInvitation : copy.body}
            </p>

            {addFailure ? (
              <div className="w-full" role="alert">
                <AlertComponent
                  message={addFailure}
                  type={'failure'}
                  onAlertClose={() => setAddFailure(null)}
                />
              </div>
            ) : null}

            <div>
              <label htmlFor="signup-email" className="mb-1 block text-sm">
                {copy.emailLabel}
              </label>
              <Input
                id="signup-email"
                placeholder={copy.emailPlaceholder}
                type="email"
                name="email"
                autoComplete="email"
                value={values.email}
                onChange={handleChange}
                onBlur={handleBlur}
                readOnly={locked}
                aria-describedby="signup-email-helper"
                aria-invalid={Boolean(touched.email && errors.email)}
                className={locked ? 'bg-muted cursor-not-allowed' : undefined}
              />
              <p
                id="signup-email-helper"
                className="text-muted-foreground mt-1 text-xs"
              >
                {copy.emailHelper}
              </p>
              {touched.email && errors.email ? (
                <p className="text-destructive mt-1 text-sm">{errors.email}</p>
              ) : null}
            </div>

            {hasAccount ? (
              <Button
                type="button"
                className="w-full"
                onClick={() => redirectToSignIn(values.email.trim())}
              >
                {copy.signIn}
              </Button>
            ) : (
              <>
                <p className="text-muted-foreground rounded-md border p-3 text-xs leading-relaxed">
                  {copy.proxyNotice}
                </p>

                <p className="text-muted-foreground text-xs leading-relaxed">
                  {copy.passwordPolicySummary(PASSWORD_SYMBOLS)}
                </p>

                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? copy.continuing : copy.continue}
                </Button>
              </>
            )}
          </FormikForm>
        )
      }}
    </Formik>
  )
}
