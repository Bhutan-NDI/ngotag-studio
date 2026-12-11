import { passwordRegex } from './CommonConstant'

/**
 * The account password policy, as a list of rules the screens can show before
 * anyone types (UX-EW-01 SCR-ONB-01 and SCR-ONB-04: "policy shown before
 * entry, not as an error afterwards") and name when one is unmet (ONB-01/E8).
 *
 * These rules restate `passwordRegex` in CommonConstant.ts, which the platform
 * already enforces; passwordRules.test.ts keeps the two in agreement.
 */

/** The symbols `passwordRegex` accepts. */
export const PASSWORD_SYMBOLS = '!"$%*,./:;=@^_-'

const SYMBOL_CLASS = /[!"$%*,./:;=@^_-]/
const ALLOWED_ONLY = /^[A-Za-z\d!"$%*,./:;=@^_-]*$/

export interface PasswordRule {
  id: 'length' | 'lowercase' | 'uppercase' | 'number' | 'symbol' | 'allowed'
  /** Read as a list item, and after "Your password needs …". */
  label: string
  test: (password: string) => boolean
}

export const PASSWORD_RULES: readonly PasswordRule[] = [
  {
    id: 'length',
    label: 'at least 8 characters',
    test: (p) => p.length >= 8,
  },
  {
    id: 'lowercase',
    label: 'a lowercase letter',
    test: (p) => /[a-z]/.test(p),
  },
  {
    id: 'uppercase',
    label: 'an uppercase letter',
    test: (p) => /[A-Z]/.test(p),
  },
  {
    id: 'number',
    label: 'a number',
    test: (p) => /\d/.test(p),
  },
  {
    id: 'symbol',
    label: `one of these symbols: ${PASSWORD_SYMBOLS}`,
    test: (p) => SYMBOL_CLASS.test(p),
  },
  {
    id: 'allowed',
    label: `only letters, numbers and the symbols ${PASSWORD_SYMBOLS}`,
    test: (p) => ALLOWED_ONLY.test(p),
  },
]

/** The first rule the password does not meet, or null when it meets them all. */
export function firstUnmetPasswordRule(password: string): PasswordRule | null {
  return PASSWORD_RULES.find((rule) => !rule.test(password)) ?? null
}

export function isPasswordValid(password: string): boolean {
  return (
    firstUnmetPasswordRule(password) === null && passwordRegex.test(password)
  )
}
