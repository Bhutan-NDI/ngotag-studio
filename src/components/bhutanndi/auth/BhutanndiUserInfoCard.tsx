'use client'
/* eslint-disable sort-imports */

import { CheckCircle2, Eye, EyeOff, LockKeyhole, User } from 'lucide-react'
import type { FormikErrors, FormikTouched } from 'formik'
import React from 'react'

import { AuthAlert } from '@/components/bhutanndi/ui/AuthAlert'
import {
  FIELD_BLOCK_CLASS,
  FIELD_CLASS,
  LABEL_CLASS,
} from '@/components/bhutanndi/ui/formStyles'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { Icon } from '@/components/bhutanndi/ui/icons'
import Loader from '@/components/Loader'
import { PasswordPolicyList } from '@/features/signup/PasswordPolicyList'
import { signUpCopy } from '@/config/copy/onboarding'

const copy = signUpCopy.setPassword

interface UserInfoValues {
  firstName: string
  lastName: string
  password: string
  confirmPassword: string
}

interface BhutanndiUserInfoCardProps {
  email: string | null
  values: UserInfoValues
  errors: FormikErrors<UserInfoValues>
  touched: FormikTouched<UserInfoValues>
  onChange: React.ChangeEventHandler<HTMLInputElement>
  onBlur: React.FocusEventHandler<HTMLInputElement>
  showPassword: boolean
  onToggleShowPassword: () => void
  showConfirmPassword: boolean
  onToggleShowConfirmPassword: () => void
  success: string | null
  onDismissSuccess: () => void
  failure: string | null
  onDismissFailure: () => void
  onChangeEmail?: () => void
  loading: boolean
  /** id of the policy list, which the password field is described by. */
  policyId: string
}

function FieldError({
  message,
}: {
  message?: string
}): React.JSX.Element | null {
  return message ? (
    <span
      className="text-[12px]"
      style={{ color: 'var(--bhutanndi-text-danger)' }}
    >
      {message}
    </span>
  ) : null
}

/**
 * SCR-ONB-04 — Set your password, Bhutan NDI theme. Reskins UserInfoForm.tsx's
 * fields only — the Formik instance, the validation and the account creation
 * stay there. The policy is shown before anyone types, and each rule is
 * ticked as it is met (UX-EW-01 SCR-ONB-04).
 */
export function BhutanndiUserInfoCard({
  email,
  values,
  errors,
  touched,
  onChange,
  onBlur,
  showPassword,
  onToggleShowPassword,
  showConfirmPassword,
  onToggleShowConfirmPassword,
  success,
  onDismissSuccess,
  failure,
  onDismissFailure,
  onChangeEmail,
  loading,
  policyId,
}: BhutanndiUserInfoCardProps): React.JSX.Element {
  return (
    <>
      {success ? (
        <AuthAlert
          variant="success"
          message={success}
          onDismiss={onDismissSuccess}
        />
      ) : null}
      {failure ? (
        <AuthAlert
          variant="danger"
          message={failure}
          onDismiss={onDismissFailure}
        />
      ) : null}

      {email ? (
        <span className="border-bhutanndi-grid text-bhutanndi-body relative z-[4] inline-flex max-w-full flex-wrap items-center gap-2.5 self-center rounded-full border bg-[var(--bhutanndi-mint-04)] px-4 py-2 text-[13px]">
          <CheckCircle2 className="text-bhutanndi-accent h-3.5 w-3.5 flex-none" />
          <span className="break-all">{email}</span>
          {onChangeEmail ? (
            <button
              type="button"
              onClick={onChangeEmail}
              className="ndi-plainlink text-bhutanndi-accent text-[12.5px]"
            >
              {copy.changeEmail}
            </button>
          ) : null}
        </span>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <label className={`${FIELD_BLOCK_CLASS} min-w-[140px] flex-1`}>
          <span className={LABEL_CLASS}>{copy.firstNameLabel}</span>
          <div className="relative flex items-center">
            <span className="text-bhutanndi-faint pointer-events-none absolute left-[14px]">
              <User className="h-4 w-4" />
            </span>
            <input
              name="firstName"
              required
              autoComplete="given-name"
              value={values.firstName}
              onChange={onChange}
              onBlur={onBlur}
              className={`${FIELD_CLASS} min-h-12 pl-[42px]`}
            />
          </div>
          <FieldError
            message={touched.firstName ? errors.firstName : undefined}
          />
        </label>

        <label className={`${FIELD_BLOCK_CLASS} min-w-[140px] flex-1`}>
          <span className={LABEL_CLASS}>{copy.lastNameLabel}</span>
          <div className="relative flex items-center">
            <span className="text-bhutanndi-faint pointer-events-none absolute left-[14px]">
              <User className="h-4 w-4" />
            </span>
            <input
              name="lastName"
              required
              autoComplete="family-name"
              value={values.lastName}
              onChange={onChange}
              onBlur={onBlur}
              className={`${FIELD_CLASS} min-h-12 pl-[42px]`}
            />
          </div>
          <FieldError
            message={touched.lastName ? errors.lastName : undefined}
          />
        </label>
      </div>

      <PasswordPolicyList
        id={policyId}
        heading={copy.passwordPolicyHeading}
        password={values.password}
      />

      <label className={FIELD_BLOCK_CLASS}>
        <span className={LABEL_CLASS}>{copy.passwordLabel}</span>
        <div className="relative flex items-center">
          <span className="text-bhutanndi-faint pointer-events-none absolute left-[14px]">
            <LockKeyhole className="h-4 w-4" />
          </span>
          <input
            name="password"
            type={showPassword ? 'text' : 'password'}
            required
            autoComplete="new-password"
            placeholder={copy.passwordPlaceholder}
            aria-describedby={policyId}
            value={values.password}
            onChange={onChange}
            onBlur={onBlur}
            className={`${FIELD_CLASS} min-h-12 pr-[42px] pl-[42px]`}
          />
          <button
            type="button"
            onClick={onToggleShowPassword}
            aria-label={showPassword ? copy.hidePassword : copy.showPassword}
            className="ndi-plainlink text-bhutanndi-faint absolute right-[14px]"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>
        <FieldError message={touched.password ? errors.password : undefined} />
      </label>

      <label className={FIELD_BLOCK_CLASS}>
        <span className={LABEL_CLASS}>{copy.confirmPasswordLabel}</span>
        <div className="relative flex items-center">
          <span className="text-bhutanndi-faint pointer-events-none absolute left-[14px]">
            <LockKeyhole className="h-4 w-4" />
          </span>
          <input
            name="confirmPassword"
            type={showConfirmPassword ? 'text' : 'password'}
            required
            autoComplete="new-password"
            placeholder={copy.confirmPasswordPlaceholder}
            value={values.confirmPassword}
            onChange={onChange}
            onBlur={onBlur}
            className={`${FIELD_CLASS} min-h-12 pr-[42px] pl-[42px]`}
          />
          <button
            type="button"
            onClick={onToggleShowConfirmPassword}
            aria-label={
              showConfirmPassword ? copy.hidePassword : copy.showPassword
            }
            className="ndi-plainlink text-bhutanndi-faint absolute right-[14px]"
          >
            {showConfirmPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>
        <FieldError
          message={touched.confirmPassword ? errors.confirmPassword : undefined}
        />
      </label>

      <GradientButton type="submit" block disabled={loading} className="mt-1">
        {loading && <Loader size={20} isExpand={false} />}
        {loading ? copy.creatingAccount : copy.createAccount}
        {!loading && <Icon name="arrowRight" size={16} strokeWidth={2} />}
      </GradientButton>
    </>
  )
}
