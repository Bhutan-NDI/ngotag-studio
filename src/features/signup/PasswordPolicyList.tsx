'use client'

import { Check, Circle } from 'lucide-react'

import { PASSWORD_RULES } from '@/config/passwordRules'
import React from 'react'
import { isBhutanndiTheme } from '@/lib/active-theme'

interface PasswordPolicyListProps {
  heading: string
  /** When given, each rule shows whether this password meets it. */
  password?: string
  id?: string
}

/**
 * The password policy, stated before anyone types (UX-EW-01 SCR-ONB-01 and
 * SCR-ONB-04). With a password, each rule is ticked as it is met; the tick
 * reinforces the words, it never replaces them.
 */
export function PasswordPolicyList({
  heading,
  password,
  id,
}: PasswordPolicyListProps): React.JSX.Element {
  const bhutanndi = isBhutanndiTheme()

  return (
    <div
      id={id}
      className={
        bhutanndi
          ? 'border-bhutanndi-grid text-bhutanndi-muted relative z-[4] rounded-xl border bg-[var(--bhutanndi-fill-sunk)] px-3.5 py-3 text-[12.5px] leading-[1.5]'
          : 'text-muted-foreground rounded-md border p-3 text-xs leading-relaxed'
      }
    >
      <p className={bhutanndi ? 'text-bhutanndi-body m-0 mb-1.5' : 'mb-1.5'}>
        {heading}
      </p>
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {PASSWORD_RULES.map((rule) => {
          // Nothing typed yet meets nothing, even rules an empty string passes.
          const met = Boolean(password) && rule.test(password ?? '')
          return (
            <li key={rule.id} className="flex items-start gap-2">
              {met ? (
                <Check
                  aria-hidden="true"
                  className={`mt-0.5 h-3.5 w-3.5 flex-none ${bhutanndi ? 'text-bhutanndi-accent' : 'text-[var(--color-green)]'}`}
                />
              ) : (
                <Circle
                  aria-hidden="true"
                  className="mt-0.5 h-3.5 w-3.5 flex-none opacity-50"
                />
              )}
              <span>
                {rule.label}
                {password !== undefined ? (
                  <span className="sr-only">
                    {met ? ' — met' : ' — not yet'}
                  </span>
                ) : null}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
