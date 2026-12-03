'use client'

import * as Yup from 'yup'

import { Eye, EyeOff } from 'lucide-react'
import { Formik, Form as FormikForm } from 'formik'
import { type JSX, useState } from 'react'
import {
  type SignUpOrigin,
  signInAfterSignUp,
  signUpSession,
} from '@/features/signup/signupSession'

import { AlertComponent } from '@/components/AlertComponent'
import { BhutanndiUserInfoCard } from '@/components/bhutanndi/auth/BhutanndiUserInfoCard'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PasswordPolicyList } from '@/features/signup/PasswordPolicyList'
import { classifySignUpFailure } from '@/features/signup/signupContract'
import { createAccount } from '@/features/signup/signupApi'
import { firstUnmetPasswordRule } from '@/config/passwordRules'
import { isBhutanndiTheme } from '@/lib/active-theme'
import { passwordValueEncryption } from '@/utils/passwordEncryption'
import { signUpCopy } from '@/config/copy/onboarding'
import { useRouter } from 'next/navigation'

interface StepUserInfoProps {
  /** The confirmed address, when known; the token is what the platform trusts. */
  email: string | null
  /** The set-password token (FLOW-ONB-01 S7); null until the platform issues one. */
  setPasswordToken: string | null
  origin: SignUpOrigin
  /** ONB-01/E9 — the token is expired or used: a new link can be sent. */
  onTokenExpired: () => void
  /** ONB-01/E9 — the token is missing or unknown: start again. */
  onTokenInvalid: () => void
  /** Absent when the address can't be changed (an invitee's is fixed). */
  onChangeEmail?: () => void
}

export enum Devices {
  Linux = 'linux',
}

const copy = signUpCopy.setPassword
const POLICY_ID = 'signup-password-policy'

const validationSchema = Yup.object().shape({
  firstName: Yup.string()
    .trim()
    .required(copy.firstNameRequired)
    .min(2, copy.nameTooShort)
    .max(50, copy.nameTooLong),
  lastName: Yup.string()
    .trim()
    .required(copy.lastNameRequired)
    .min(2, copy.nameTooShort)
    .max(50, copy.nameTooLong),
  password: Yup.string()
    .required(copy.passwordRequired)
    .test('policy', (value, context) => {
      // ONB-01/E8: name the rule that isn't met, not the whole policy.
      const unmet = firstUnmetPasswordRule(value ?? '')
      return unmet
        ? context.createError({ message: copy.passwordNeeds(unmet.label) })
        : true
    }),
  confirmPassword: Yup.string()
    .required(copy.confirmRequired)
    .oneOf([Yup.ref('password')], copy.passwordsDoNotMatch),
})

/**
 * SCR-ONB-04 — Set your password: name and password, then the account is
 * created with the set-password token (FLOW-ONB-01 steps 6–7). A failure
 * never clears what was typed (ONB-01/E5).
 */
export default function UserInfoForm({
  email,
  setPasswordToken,
  origin,
  onTokenExpired,
  onTokenInvalid,
  onChangeEmail,
}: StepUserInfoProps): JSX.Element {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [success, setSuccess] = useState<string | null>(null)
  const [failure, setFailure] = useState<string | null>(null)

  const onSubmit = async (values: {
    firstName: string
    lastName: string
    password: string
  }): Promise<void> => {
    // The token is spent once the account exists: a second press would fail.
    if (success) {
      return
    }
    setSuccess(null)
    setFailure(null)
    setLoading(true)
    try {
      const encryptedPassword = await passwordValueEncryption(values.password)
      const result = await createAccount({
        email,
        encryptedPassword,
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        setPasswordToken,
      })

      if (result.ok) {
        signUpSession.clearSetPassword()
        setSuccess(copy.accountCreated)
        setTimeout(() => {
          router.push(signInAfterSignUp(email, origin))
        }, 2000)
        return
      }

      const failureKind = classifySignUpFailure(result.failure)
      const platformMessage =
        result.failure.kind === 'http' ? result.failure.message : undefined
      switch (failureKind) {
        case 'tokenExpired':
          onTokenExpired()
          return
        case 'tokenInvalid':
          onTokenInvalid()
          return
        case 'offline':
          setFailure(copy.notSent)
          return
        case 'unavailable':
          setFailure(copy.couldNotFinish)
          return
        default:
          setFailure(platformMessage || copy.couldNotFinish)
      }
    } catch {
      // passwordValueEncryption failing means nothing reached the platform.
      setFailure(copy.notSent)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Formik
      initialValues={{
        firstName: '',
        lastName: '',
        password: '',
        confirmPassword: '',
      }}
      validationSchema={validationSchema}
      onSubmit={onSubmit}
    >
      {({ errors, touched, handleChange, handleBlur, values }) => {
        if (isBhutanndiTheme()) {
          return (
            <FormikForm
              noValidate
              className="relative z-[4] flex flex-col gap-[14px]"
            >
              <BhutanndiUserInfoCard
                email={email}
                values={values}
                errors={errors}
                touched={touched}
                onChange={handleChange}
                onBlur={handleBlur}
                showPassword={showPassword}
                onToggleShowPassword={() => setShowPassword(!showPassword)}
                showConfirmPassword={showConfirmPassword}
                onToggleShowConfirmPassword={() =>
                  setShowConfirmPassword(!showConfirmPassword)
                }
                success={success}
                onDismissSuccess={() => setSuccess(null)}
                failure={failure}
                onDismissFailure={() => setFailure(null)}
                onChangeEmail={onChangeEmail}
                loading={loading || Boolean(success)}
                policyId={POLICY_ID}
              />
            </FormikForm>
          )
        }

        return (
          <FormikForm noValidate className="space-y-4">
            {success ? (
              <div className="w-full" role="status">
                <AlertComponent
                  message={success}
                  type={'success'}
                  onAlertClose={() => setSuccess(null)}
                />
              </div>
            ) : null}
            {failure ? (
              <div className="w-full" role="alert">
                <AlertComponent
                  message={failure}
                  type={'failure'}
                  onAlertClose={() => setFailure(null)}
                />
              </div>
            ) : null}

            {email ? (
              <p className="text-muted-foreground text-center text-sm break-all">
                {email}{' '}
                {onChangeEmail ? (
                  <button
                    type="button"
                    onClick={onChangeEmail}
                    className="url-link hover:underline"
                  >
                    {copy.changeEmail}
                  </button>
                ) : null}
              </p>
            ) : null}

            <div className="flex flex-wrap gap-3">
              <div className="min-w-[140px] flex-1">
                <label
                  htmlFor="signup-first-name"
                  className="mb-1 block text-sm"
                >
                  {copy.firstNameLabel}
                </label>
                <Input
                  id="signup-first-name"
                  name="firstName"
                  autoComplete="given-name"
                  value={values.firstName}
                  onChange={handleChange}
                  onBlur={handleBlur}
                />
                {errors.firstName && touched.firstName ? (
                  <p className="text-destructive mt-1 text-sm">
                    {errors.firstName}
                  </p>
                ) : null}
              </div>
              <div className="min-w-[140px] flex-1">
                <label
                  htmlFor="signup-last-name"
                  className="mb-1 block text-sm"
                >
                  {copy.lastNameLabel}
                </label>
                <Input
                  id="signup-last-name"
                  name="lastName"
                  autoComplete="family-name"
                  value={values.lastName}
                  onChange={handleChange}
                  onBlur={handleBlur}
                />
                {errors.lastName && touched.lastName ? (
                  <p className="text-destructive mt-1 text-sm">
                    {errors.lastName}
                  </p>
                ) : null}
              </div>
            </div>

            <PasswordPolicyList
              id={POLICY_ID}
              heading={copy.passwordPolicyHeading}
              password={values.password}
            />

            <div>
              <label htmlFor="signup-password" className="mb-1 block text-sm">
                {copy.passwordLabel}
              </label>
              <div className="relative">
                <Input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="new-password"
                  placeholder={copy.passwordPlaceholder}
                  aria-describedby={POLICY_ID}
                  value={values.password}
                  onChange={handleChange}
                  onBlur={handleBlur}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={
                    showPassword ? copy.hidePassword : copy.showPassword
                  }
                  className="text-muted-foreground absolute top-2.5 right-3 focus:outline-none"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && touched.password ? (
                <p className="text-destructive mt-1 text-sm">
                  {errors.password}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="signup-confirm-password"
                className="mb-1 block text-sm"
              >
                {copy.confirmPasswordLabel}
              </label>
              <div className="relative">
                <Input
                  id="signup-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  autoComplete="new-password"
                  placeholder={copy.confirmPasswordPlaceholder}
                  value={values.confirmPassword}
                  onChange={handleChange}
                  onBlur={handleBlur}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={
                    showConfirmPassword ? copy.hidePassword : copy.showPassword
                  }
                  className="text-muted-foreground absolute top-2.5 right-3 focus:outline-none"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.confirmPassword && touched.confirmPassword ? (
                <p className="text-destructive mt-1 text-sm">
                  {errors.confirmPassword}
                </p>
              ) : null}
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={loading || Boolean(success)}
            >
              {loading ? copy.creatingAccount : copy.createAccount}
            </Button>
          </FormikForm>
        )
      }}
    </Formik>
  )
}
