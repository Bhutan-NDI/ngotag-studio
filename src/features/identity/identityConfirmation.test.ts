import {
  CONFIRM_IDENTITY_PATH,
  IDENTITY_ERROR_CODES,
  IDENTITY_NOT_CONFIRMED_ERROR,
  blockedActionFromRequest,
  confirmIdentityHref,
  formatCountdown,
  initialStateFor,
  isIdentityNotConfirmedError,
  isInFlight,
  isTransientPollError,
  parseBlockedAction,
  safeReturnTo,
  showsSettingsEntry,
  stateFromError,
  stateFromStatus,
} from './identityConfirmation'
import { blockedActionLine, confirmIdentityText, safetyLine } from './strings'
import { describe, expect, it } from 'vitest'

const NOW = Date.parse('2026-12-02T10:00:00.000Z')
const LATER = '2026-12-02T10:05:00.000Z'
const EARLIER = '2026-12-02T09:59:59.000Z'

describe('stateFromStatus', () => {
  it('maps each outcome the platform reports to a SCR-ONB-06 state', () => {
    expect(stateFromStatus('confirmed', LATER, NOW)).toBe('success')
    expect(stateFromStatus('declined', LATER, NOW)).toBe('declined')
    expect(stateFromStatus('expired', LATER, NOW)).toBe('timed_out')
    expect(stateFromStatus('identity_in_use', LATER, NOW)).toBe('already_used')
  })

  it('separates waiting to be scanned, waiting for your answer and checking', () => {
    expect(stateFromStatus('pending', LATER, NOW)).toBe('waiting_scan')
    expect(stateFromStatus('scanned', LATER, NOW)).toBe('waiting_answer')
    expect(stateFromStatus('checking', LATER, NOW)).toBe('checking')
  })

  it('times out an unanswered request after its deadline, but not one being checked', () => {
    expect(stateFromStatus('pending', EARLIER, NOW)).toBe('timed_out')
    expect(stateFromStatus('scanned', EARLIER, NOW)).toBe('timed_out')
    expect(stateFromStatus('pending', 'not a date', NOW)).toBe('timed_out')
    expect(stateFromStatus('checking', EARLIER, NOW)).toBe('checking')
  })

  it('treats a status it does not know as unavailable, not as success', () => {
    expect(stateFromStatus('surprise' as never, LATER, NOW)).toBe(
      'service_unavailable',
    )
  })
})

describe('stateFromError', () => {
  it('reports a request that never reached the platform as offline', () => {
    expect(
      stateFromError(
        new Error('Please check your internet connectivity and try again'),
      ),
    ).toBe('offline')
    expect(stateFromError(undefined)).toBe('offline')
  })

  it('maps the platform error codes', () => {
    expect(
      stateFromError({
        statusCode: 409,
        errorCode: IDENTITY_ERROR_CODES.inUse,
      }),
    ).toBe('already_used')
    expect(
      stateFromError({
        statusCode: 409,
        errorCode: IDENTITY_ERROR_CODES.alreadyConfirmed,
      }),
    ).toBe('already_confirmed')
    expect(
      stateFromError({
        statusCode: 503,
        errorCode: IDENTITY_ERROR_CODES.unavailable,
      }),
    ).toBe('service_unavailable')
    expect(stateFromError({ statusCode: 500 })).toBe('service_unavailable')
  })
})

describe('who is offered the scan', () => {
  it('never offers it to a role account such as the NDI root account', () => {
    expect(
      initialStateFor({ isRootAccount: true, isIdentityConfirmed: false }),
    ).toBe('role_account')
    expect(
      showsSettingsEntry({ isRootAccount: true, isIdentityConfirmed: false }),
    ).toBe(false)
  })

  it('removes the settings entry once the account is anchored', () => {
    expect(initialStateFor({ isIdentityConfirmed: true })).toBe(
      'already_confirmed',
    )
    expect(showsSettingsEntry({ isIdentityConfirmed: true })).toBe(false)
  })

  it('offers it to an unanchored personal account, and not before the profile says so', () => {
    expect(initialStateFor({ isIdentityConfirmed: false })).toBe('default')
    expect(showsSettingsEntry({ isIdentityConfirmed: false })).toBe(true)
    expect(showsSettingsEntry({})).toBe(false)
    expect(showsSettingsEntry(null)).toBe(false)
  })
})

describe('isInFlight', () => {
  it('keeps asking only while a request is open', () => {
    for (const state of [
      'waiting_scan',
      'waiting_answer',
      'checking',
    ] as const) {
      expect(isInFlight(state)).toBe(true)
    }
    for (const state of [
      'default',
      'success',
      'declined',
      'timed_out',
      'no_wallet',
      'already_used',
      'offline',
      'service_unavailable',
    ] as const) {
      expect(isInFlight(state)).toBe(false)
    }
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
  })
})

describe('coming from a blocked action', () => {
  it('follows only a path inside Studio', () => {
    expect(safeReturnTo('/invitations/abc?tab=approve')).toBe(
      '/invitations/abc?tab=approve',
    )
    expect(safeReturnTo('https://evil.example')).toBeUndefined()
    expect(safeReturnTo('//evil.example')).toBeUndefined()
    expect(safeReturnTo('/\\evil.example')).toBeUndefined()
    expect(safeReturnTo('')).toBeUndefined()
  })

  it('refuses a tab, newline or other control character the URL parser would drop', () => {
    expect(safeReturnTo('/\t/evil.example')).toBeUndefined()
    expect(safeReturnTo('/\n/evil.example')).toBeUndefined()
    expect(safeReturnTo('/\r/evil.example')).toBeUndefined()
    expect(safeReturnTo('/\u0000/evil.example')).toBeUndefined()
    expect(safeReturnTo('/\u007f/evil.example')).toBeUndefined()
    expect(safeReturnTo('/dashboard#top')).toBe('/dashboard#top')
  })

  it('names the action from the request the platform refused with E15', () => {
    expect(
      blockedActionFromRequest(
        'post',
        'https://api.example/v1/platform/organisation-invitations',
      ),
    ).toBe('invite')
    expect(
      blockedActionFromRequest(
        'post',
        '/platform/organisation-invitations/0b6f/approve',
      ),
    ).toBe('approve-invitation')
    expect(
      blockedActionFromRequest(
        'POST',
        '/users/organisation-invitations/0b6f?x=1',
      ),
    ).toBe('accept-invitation')
    expect(
      blockedActionFromRequest('get', '/users/organisation-invitations/0b6f'),
    ).toBeUndefined()
    expect(
      blockedActionFromRequest('post', '/orgs/abc/credentials'),
    ).toBeUndefined()
    expect(blockedActionFromRequest(undefined, undefined)).toBeUndefined()
  })

  it('accepts only the actions it knows', () => {
    expect(parseBlockedAction('accept-invitation')).toBe('accept-invitation')
    expect(parseBlockedAction('delete-everything')).toBeUndefined()
    expect(parseBlockedAction(undefined)).toBeUndefined()
  })

  it('links with the return path and the action', () => {
    expect(confirmIdentityHref()).toBe(CONFIRM_IDENTITY_PATH)
    expect(confirmIdentityHref('/invitations/abc', 'accept-invitation')).toBe(
      `${CONFIRM_IDENTITY_PATH}?returnTo=%2Finvitations%2Fabc&action=accept-invitation`,
    )
    expect(
      confirmIdentityHref('https://evil.example', 'approve-invitation'),
    ).toBe(`${CONFIRM_IDENTITY_PATH}?action=approve-invitation`)
  })
})

describe('SCR-ONB-06 copy', () => {
  it('says what is kept before the person approves, in the spec’s words', () => {
    expect(confirmIdentityText.body).toBe(
      'We’ll ask your NDI wallet for your name and citizenship ID. We keep your name and a protected reference to your citizenship ID, so this account can only ever be yours.',
    )
  })

  it('names the action being unlocked (ONB-02/E15)', () => {
    expect(blockedActionLine['accept-invitation']).toBe(
      'To accept this invitation, first confirm your identity.',
    )
    expect(blockedActionLine['approve-invitation']).toBe(
      'To invite or approve agency and administrator invitations, first confirm your identity.',
    )
  })

  it('has a safety line for every blocked action', () => {
    expect(safetyLine['approve-invitation']).toBe('Nothing has been approved.')
    expect(safetyLine['accept-invitation']).toBe(
      'Your invitation is still waiting.',
    )
    expect(safetyLine.invite).toBeTruthy()
  })

  it('shows the verified name on success, and never names the other account', () => {
    expect(confirmIdentityText.success('Karma Wangmo')).toBe(
      'Confirmed as Karma Wangmo.',
    )
    expect(confirmIdentityText.alreadyUsed).toBe(
      'This identity is already linked to another account.',
    )
  })
})

describe('while the request is open', () => {
  it('retries a dropped check or one too many this minute, but not a real answer', () => {
    expect(isTransientPollError(new Error('offline'))).toBe(true)
    expect(isTransientPollError({ statusCode: 429 })).toBe(true)
    expect(isTransientPollError({ statusCode: 503 })).toBe(false)
    expect(
      isTransientPollError({
        statusCode: 409,
        errorCode: IDENTITY_ERROR_CODES.inUse,
      }),
    ).toBe(false)
  })

  it('counts down in minutes and seconds, never below zero', () => {
    expect(formatCountdown(300)).toBe('5:00')
    expect(formatCountdown(65)).toBe('1:05')
    expect(formatCountdown(-3)).toBe('0:00')
  })
})
