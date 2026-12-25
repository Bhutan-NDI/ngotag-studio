'use client'
/* eslint-disable sort-imports */

import { Mail } from 'lucide-react'
import React from 'react'

import { AuthAlert } from '@/components/bhutanndi/ui/AuthAlert'
import {
  FIELD_BLOCK_CLASS,
  FIELD_CLASS,
  LABEL_CLASS,
} from '@/components/bhutanndi/ui/formStyles'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { Icon } from '@/components/bhutanndi/ui/icons'
import { PASSWORD_SYMBOLS } from '@/config/passwordRules'
import { signUpCopy } from '@/config/copy/onboarding'

const copy = signUpCopy.signUp

interface BhutanndiSignupEmailCardProps {
  email: string
  error?: string
  onChange: React.ChangeEventHandler<HTMLInputElement>
  onBlur: React.FocusEventHandler<HTMLInputElement>
  locked: boolean
  busy: boolean
  addFailure: string | null
  onDismissFailure: () => void
  /** ONB-01/A1: say the invitee has an account, and offer to sign in. */
  hasAccount: boolean
  onSignIn: () => void
}

/**
 * SCR-ONB-01 — Sign up, Bhutan NDI theme. Reskins EmailVerificationForm.tsx's
 * fields only; the Formik instance, the address check and the verification
 * mail stay in that file. "Check your email" is its own page now
 * (SCR-ONB-02, /sign-up/check-email).
 */
export function BhutanndiSignupEmailCard({
  email,
  error,
  onChange,
  onBlur,
  locked,
  busy,
  addFailure,
  onDismissFailure,
  hasAccount,
  onSignIn,
}: BhutanndiSignupEmailCardProps): React.JSX.Element {
  return (
    <>
      {addFailure ? (
        <AuthAlert
          variant="danger"
          message={addFailure}
          onDismiss={onDismissFailure}
        />
      ) : null}

      {hasAccount ? (
        <p
          role="status"
          className="border-bhutanndi-grid text-bhutanndi-accent relative z-[4] m-0 flex items-start gap-2.5 rounded-xl border bg-[var(--bhutanndi-mint-08)] px-3.5 py-3 text-[13px] leading-[1.5]"
        >
          <Icon
            name="userCheck"
            size={15}
            strokeWidth={2}
            className="mt-px flex-none"
          />
          <span className="flex-1">{copy.alreadyHaveAccountForInvitation}</span>
        </p>
      ) : (
        <p className="text-bhutanndi-muted relative z-[4] m-0 text-[13.5px] leading-[1.55]">
          {copy.body}
        </p>
      )}

      <label className={FIELD_BLOCK_CLASS}>
        <span className={LABEL_CLASS}>{copy.emailLabel}</span>
        <div className="relative flex items-center">
          <span className="text-bhutanndi-faint pointer-events-none absolute left-[14px]">
            <Mail className="h-4 w-4" />
          </span>
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder={copy.emailPlaceholder}
            value={email}
            onChange={onChange}
            onBlur={onBlur}
            readOnly={locked}
            disabled={busy}
            aria-describedby="signup-email-helper"
            aria-invalid={Boolean(error)}
            className={`${FIELD_CLASS} min-h-12 pl-[42px] ${locked ? 'opacity-60' : ''}`}
          />
        </div>
        <span
          id="signup-email-helper"
          className="text-bhutanndi-faint text-[12px] leading-[1.5]"
        >
          {copy.emailHelper}
        </span>
        {error ? (
          <span
            className="text-[12px]"
            style={{ color: 'var(--bhutanndi-text-danger)' }}
          >
            {error}
          </span>
        ) : null}
      </label>

      {hasAccount ? (
        <GradientButton type="button" block onClick={onSignIn} className="mt-1">
          {copy.signIn}
          <Icon name="arrowRight" size={16} strokeWidth={2} />
        </GradientButton>
      ) : (
        <>
          <p className="border-bhutanndi-grid text-bhutanndi-muted relative z-[4] m-0 flex items-start gap-2.5 rounded-xl border bg-[var(--bhutanndi-fill-sunk)] px-3.5 py-3 text-[12.5px] leading-[1.5]">
            <Icon
              name="userCheck"
              size={15}
              strokeWidth={2}
              className="mt-px flex-none"
            />
            <span className="flex-1">{copy.proxyNotice}</span>
          </p>

          <p className="text-bhutanndi-muted relative z-[4] m-0 flex items-start gap-2.5 text-[12.5px] leading-[1.5]">
            <Icon
              name="lock"
              size={14}
              strokeWidth={2}
              className="mt-px flex-none"
            />
            <span className="flex-1">
              {copy.passwordPolicySummary(PASSWORD_SYMBOLS)}
            </span>
          </p>

          <GradientButton type="submit" block disabled={busy} className="mt-1">
            {busy ? copy.continuing : copy.continue}
            {busy ? null : <Icon name="arrowRight" size={16} strokeWidth={2} />}
          </GradientButton>
        </>
      )}
    </>
  )
}
