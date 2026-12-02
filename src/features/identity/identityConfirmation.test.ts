import {
  CONFIRM_IDENTITY_PATH,
  IDENTITY_ERROR_CODES,
  IDENTITY_NOT_CONFIRMED_ERROR,
  confirmIdentityHref,
  formatCountdown,
  initialStateFor,
  isIdentityNotConfirmedError,
  isTerminal,
  safeReturnTo,
  secondsLeft,
  stateFromErrorCode,
  stateFromStatus,
} from './identityConfirmation'
import { describe, expect, it } from 'vitest'

import { confirmIdentityText } from './strings'

const NOW = Date.parse('2026-12-02T10:00:00.000Z')
const LATER = '2026-12-02T10:05:00.000Z'
const EARLIER = '2026-12-02T09:59:59.000Z'

describe('stateFromStatus', () => {
  it('maps each outcome the platform reports', () => {
    expect(stateFromStatus('confirmed', LATER, NOW)).toBe('approved')
    expect(stateFromStatus('declined', LATER, NOW)).toBe('declined')
    expect(stateFromStatus('expired', LATER, NOW)).toBe('timed_out')
    expect(stateFromStatus('identity_in_use', LATER, NOW)).toBe('in_use')
  })

  it('keeps waiting, or shows the scan, before the deadline', () => {
    expect(stateFromStatus('pending', LATER, NOW)).toBe('waiting')
    expect(stateFromStatus('scanned', LATER, NOW)).toBe('scanned')
  })

  it('times out a request still open after its deadline, or with an unreadable one', () => {
    expect(stateFromStatus('pending', EARLIER, NOW)).toBe('timed_out')
    expect(stateFromStatus('scanned', EARLIER, NOW)).toBe('timed_out')
    expect(stateFromStatus('pending', 'not a date', NOW)).toBe('timed_out')
  })

  it('treats a status it does not know as unavailable, not as success', () => {
    expect(stateFromStatus('surprise' as never, LATER, NOW)).toBe('unavailable')
  })
})

describe('stateFromErrorCode', () => {
  it('maps the platform error codes', () => {
    expect(stateFromErrorCode(IDENTITY_ERROR_CODES.inUse)).toBe('in_use')
    expect(stateFromErrorCode(IDENTITY_ERROR_CODES.alreadyConfirmed)).toBe(
      'already_confirmed',
    )
    expect(stateFromErrorCode(IDENTITY_ERROR_CODES.unavailable)).toBe(
      'unavailable',
    )
    expect(stateFromErrorCode(undefined)).toBe('unavailable')
  })
})

describe('initialStateFor', () => {
  it('never offers the scan to the root account, which is a role account', () => {
    expect(
      initialStateFor({ isRootAccount: true, isIdentityConfirmed: false }),
    ).toBe('role_account')
  })

  it('starts confirmed accounts on that, and everyone else on the notice', () => {
    expect(initialStateFor({ isIdentityConfirmed: true })).toBe(
      'already_confirmed',
    )
    expect(initialStateFor({ isIdentityConfirmed: false })).toBe('intro')
    expect(initialStateFor(undefined)).toBe('intro')
  })
})

describe('isTerminal', () => {
  it('ends on outcomes, not while a request is open or before one starts', () => {
    for (const state of [
      'approved',
      'declined',
      'timed_out',
      'in_use',
      'already_confirmed',
      'unavailable',
      'role_account',
    ] as const) {
      expect(isTerminal(state)).toBe(true)
    }
    for (const state of ['intro', 'waiting', 'scanned', 'no_wallet'] as const) {
      expect(isTerminal(state)).toBe(false)
    }
  })
})

describe('countdown', () => {
  it('counts whole seconds down to zero, never below', () => {
    expect(secondsLeft(LATER, NOW)).toBe(300)
    expect(secondsLeft(LATER, NOW + 299_500)).toBe(1)
    expect(secondsLeft(EARLIER, NOW)).toBe(0)
    expect(secondsLeft('not a date', NOW)).toBe(0)
  })

  it('formats as minutes and seconds', () => {
    expect(formatCountdown(245)).toBe('4:05')
    expect(formatCountdown(0)).toBe('0:00')
    expect(formatCountdown(-3)).toBe('0:00')
  })
})

describe('isIdentityNotConfirmedError', () => {
  it('recognises E15 however the API helpers carry it', () => {
    expect(
      isIdentityNotConfirmedError({ errorCode: IDENTITY_NOT_CONFIRMED_ERROR }),
    ).toBe(true)
    expect(
      isIdentityNotConfirmedError({ code: IDENTITY_NOT_CONFIRMED_ERROR }),
    ).toBe(true)
  })

  it('ignores anything else', () => {
    expect(
      isIdentityNotConfirmedError({
        errorCode: 'INVITATION_E1_NOT_PLATFORM_ADMIN',
      }),
    ).toBe(false)
    expect(
      isIdentityNotConfirmedError(new Error(IDENTITY_NOT_CONFIRMED_ERROR)),
    ).toBe(false)
    expect(isIdentityNotConfirmedError(null)).toBe(false)
    expect(isIdentityNotConfirmedError('E15')).toBe(false)
  })
})

describe('returnTo', () => {
  it('follows only a path inside Studio', () => {
    expect(safeReturnTo('/invitations/abc?tab=approve')).toBe(
      '/invitations/abc?tab=approve',
    )
    expect(safeReturnTo('https://evil.example')).toBeUndefined()
    expect(safeReturnTo('//evil.example')).toBeUndefined()
    expect(safeReturnTo('/\\evil.example')).toBeUndefined()
    expect(safeReturnTo('')).toBeUndefined()
    expect(safeReturnTo(null)).toBeUndefined()
  })

  it('links to the screen, carrying a safe return path only', () => {
    expect(confirmIdentityHref()).toBe(CONFIRM_IDENTITY_PATH)
    expect(confirmIdentityHref('/invitations/abc')).toBe(
      `${CONFIRM_IDENTITY_PATH}?returnTo=%2Finvitations%2Fabc`,
    )
    expect(confirmIdentityHref('https://evil.example')).toBe(
      CONFIRM_IDENTITY_PATH,
    )
  })
})

describe('copy', () => {
  it('says what is kept and why, in ADR-001’s words', () => {
    expect(confirmIdentityText.keptAndWhy).toBe(
      'We keep your name and a protected reference to your citizenship ID, so this account can only ever be yours.',
    )
  })

  it('never names the other account when the identity is in use', () => {
    expect(confirmIdentityText.inUseBody).not.toMatch(/@|email address/i)
  })
})
