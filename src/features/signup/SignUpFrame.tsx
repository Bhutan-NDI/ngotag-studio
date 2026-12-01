'use client'
/* eslint-disable sort-imports */

import React, { type ReactNode } from 'react'

import DynamicApplicationLogo from '@/features/components/DynamicLogo'
import Footer from '@/components/Footer'
import { BhutanndiAuthShell } from '@/components/bhutanndi/auth/BhutanndiAuthShell'
import {
  PasswordScene,
  SecureSignInScene,
} from '@/components/bhutanndi/auth/scenes'
import { Icon } from '@/components/bhutanndi/ui/icons'
import { isBhutanndiTheme } from '@/lib/active-theme'
import { signUpCopy } from '@/config/copy/onboarding'

const appTitle = process.env.NEXT_PUBLIC_APP_TITLE?.trim() || 'Studio'
const TOTAL_STEPS = 2

interface SignUpFrameProps {
  children: ReactNode
  heading: string
  subheading?: string
  /** Which left-rail story to tell on the Bhutan NDI shell. */
  rail: 'email' | 'password'
  /** "Step N of 2": 1 for the address, 2 for the password; omit for neither. */
  step?: 1 | 2
  /** The free-plan notice is shown only on the first step, before anything is created. */
  showFreePlanNotice?: boolean
}

/**
 * The page frame shared by every sign-up screen (SCR-ONB-01 to SCR-ONB-04).
 * Bhutan NDI theme: BhutanndiAuthShell with the step rail. Other themes: the
 * original centred card. Neither uses a fixed height or width, so longer
 * strings wrap rather than clip (UX-EW-01 §2.4).
 */
export function SignUpFrame({
  children,
  heading,
  subheading,
  rail,
  step,
  showFreePlanNotice = false,
}: SignUpFrameProps): React.JSX.Element {
  if (isBhutanndiTheme()) {
    const railContent =
      rail === 'email'
        ? {
            scene: <SecureSignInScene />,
            title: (
              <>
                {signUpCopy.rail.emailTitleLead}{' '}
                <span className="ndi-wave-text">
                  {appTitle} {signUpCopy.rail.emailTitleEmphasis}
                </span>
              </>
            ),
            lead: signUpCopy.rail.emailLead,
          }
        : {
            scene: <PasswordScene />,
            title: (
              <>
                {signUpCopy.rail.passwordTitleLead}{' '}
                <span className="ndi-wave-text">
                  {signUpCopy.rail.passwordTitleEmphasis}
                </span>
              </>
            ),
            lead: signUpCopy.rail.passwordLead,
          }

    return (
      <BhutanndiAuthShell
        scene={railContent.scene}
        title={railContent.title}
        lead={railContent.lead}
      >
        <header className="relative z-[4] mb-5 flex flex-col items-center gap-2.5 text-center">
          {step ? (
            <div className="flex w-full max-w-[168px] flex-col items-center gap-2">
              <span className="font-bhutanndi-mono text-bhutanndi-faint text-[10px] tracking-[0.16em] uppercase">
                {signUpCopy.stepOf(step, TOTAL_STEPS)}
              </span>
              <span
                role="progressbar"
                aria-valuemin={1}
                aria-valuemax={TOTAL_STEPS}
                aria-valuenow={step}
                aria-label={signUpCopy.stepOf(step, TOTAL_STEPS)}
                className="flex w-full gap-1.5"
              >
                {[1, 2].map((s) => (
                  <span
                    key={s}
                    className="h-[3px] flex-1 rounded-full"
                    style={
                      s <= step
                        ? {
                            background: 'var(--bhutanndi-grad-mint)',
                            boxShadow: 'var(--bhutanndi-glow-sm)',
                          }
                        : { background: 'var(--bhutanndi-border-grid)' }
                    }
                  />
                ))}
              </span>
            </div>
          ) : null}

          <div>
            <h1 className="text-bhutanndi-strong font-display m-0 text-[26px] leading-[1.15] font-semibold tracking-[-0.025em]">
              {heading}
            </h1>
            {subheading ? (
              <p className="text-bhutanndi-muted m-0 mt-1.5 text-[14px] leading-[1.5]">
                {subheading}
              </p>
            ) : null}
          </div>
        </header>

        {showFreePlanNotice ? (
          <p className="border-bhutanndi-grid text-bhutanndi-muted relative z-[4] m-0 mb-4 flex items-start gap-2.5 rounded-xl border bg-[var(--bhutanndi-fill-sunk)] px-3.5 py-3 text-[13px] leading-[1.5]">
            <Icon
              name="info"
              size={15}
              strokeWidth={2}
              className="mt-px flex-none"
            />
            <span className="flex-1">{signUpCopy.freePlanNotice}</span>
          </p>
        ) : null}

        {children}
      </BhutanndiAuthShell>
    )
  }

  return (
    <div className="relative flex h-dvh flex-col overflow-y-auto bg-[image:var(--card-gradient)]">
      <div className="absolute top-4 left-4 z-20">
        <DynamicApplicationLogo />
      </div>
      <div className="relative flex w-full flex-1 flex-col items-center justify-center px-4 py-16">
        {showFreePlanNotice ? (
          <div className="mb-4 w-full max-w-md rounded-md border border-yellow-300 bg-yellow-50 p-4 text-yellow-800 dark:border-yellow-700 dark:bg-yellow-950 dark:text-yellow-300">
            <p className="mt-1 text-sm">{signUpCopy.freePlanNotice}</p>
          </div>
        ) : null}
        <div className="bg-card border-border relative z-10 w-full max-w-md overflow-hidden rounded-xl border p-8 shadow-xl">
          <h1 className="mb-2 text-center text-xl font-semibold">{heading}</h1>
          {subheading ? (
            <p className="text-muted-foreground mb-4 text-center text-sm">
              {subheading}
            </p>
          ) : null}
          {step ? (
            <div
              className="mb-6 flex items-center justify-center gap-2"
              role="progressbar"
              aria-valuemin={1}
              aria-valuemax={TOTAL_STEPS}
              aria-valuenow={step}
              aria-label={signUpCopy.stepOf(step, TOTAL_STEPS)}
            >
              {[1, 2].map((s, i) => (
                <React.Fragment key={s}>
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${step === s ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
                  >
                    {s}
                  </div>
                  {i < 1 ? (
                    <div
                      className={`h-1 w-6 rounded-full ${step > s ? 'bg-primary' : 'bg-muted'}`}
                    />
                  ) : null}
                </React.Fragment>
              ))}
            </div>
          ) : null}
          {children}
        </div>
      </div>
      <Footer />
    </div>
  )
}
