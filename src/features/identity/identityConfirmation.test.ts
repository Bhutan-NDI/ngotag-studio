import {
  CONFIRM_IDENTITY_PATH,
  IDENTITY_ERROR_CODES,
  IDENTITY_NOT_CONFIRMED_ERROR,
  blockedActionFromRequest,
  confirmIdentityHref,
  initialStateFor,
  isIdentityNotConfirmedError,
  parseBlockedAction,
  parseErrorHint,
  parsePendingConfirmation,
  resultFromStatusView,
  returnStep,
  safeHostedPageUrl,
  safeReturnTo,
  showsSettingsEntry,
  stateFromError,
  stateFromErrorHint,
  stateFromStatus,
} from './identityConfirmation'
import { blockedActionLine, confirmIdentityText, safetyLine } from './strings'
import { describe, expect, it } from 'vitest'

describe('stateFromStatus', () => {
  it('maps each status #161 reports to a SCR-ONB-06 state', () => {
    expect(stateFromStatus('CONFIRMED')).toBe('success')
    expect(stateFromStatus('DECLINED')).toBe('declined')
    expect(stateFromStatus('TIMED_OUT')).toBe('timed_out')
    expect(stateFromStatus('CANCELLED')).toBe('cancelled')
    expect(stateFromStatus('ALREADY_USED')).toBe('already_used')
    expect(stateFromStatus('NOT_CITIZENSHIP_ID')).toBe('not_citizenship_id')
    expect(stateFromStatus('FAILED')).toBe('not_accepted')
    expect(stateFromStatus('CHECKING')).toBe('checking')
  })

  it('treats a status it does not know as unavailable, not as success', () => {
    expect(stateFromStatus('surprise' as never)).toBe('service_unavailable')
  })
})

describe('resultFromStatusView (#161 GET /status)', () => {
  it('is CONFIRMED whenever the account is, whatever the request says (DL-019)', () => {
    expect(
      resultFromStatusView('r1', {
        identityConfirmed: true,
        verifiedName: 'Karma Wangmo',
        latest: { id: 'r1', status: 'WAITING' },
      }),
    ).toEqual({ status: 'CONFIRMED', verifiedName: 'Karma Wangmo' })
  })

  it('reads this request from latest, and a newer one as this one cancelled', () => {
    expect(
      resultFromStatusView('r1', {
        identityConfirmed: false,
        latest: { id: 'r1', status: 'TIMED_OUT' },
      }),
    ).toEqual({ status: 'TIMED_OUT' })
    expect(
      resultFromStatusView('r1', {
        identityConfirmed: false,
        latest: { id: 'r2', status: 'WAITING' },
      }),
    ).toEqual({ status: 'CANCELLED' })
  })

  it('is not found when this session started none', () => {
    let caught: unknown = undefined
    try {
      resultFromStatusView('r1', { identityConfirmed: false, latest: null })
    } catch (error) {
      caught = error
    }
    expect(stateFromError(caught)).toBe('lost')
  })
})

describe('back from the hosted page', () => {
  it('completes with a response_code, and asks for the status otherwise (DL-019)', () => {
    expect(returnStep('abc')).toBe('complete')
    expect(returnStep(undefined)).toBe('status')
    expect(returnStep('')).toBe('status')
  })

  it('reads an unanswered request as timed out or cancelled from the hint', () => {
    expect(stateFromErrorHint('expired')).toBe('timed_out')
    expect(stateFromErrorHint('declined')).toBe('declined')
    expect(stateFromErrorHint('cancelled')).toBe('cancelled')
  })

  it('shows failed, unavailable, an unknown reason and none as service unavailable', () => {
    expect(stateFromErrorHint('failed')).toBe('service_unavailable')
    expect(stateFromErrorHint('unavailable')).toBe('service_unavailable')
    expect(stateFromErrorHint('something_new')).toBe('service_unavailable')
    expect(stateFromErrorHint(undefined)).toBe('service_unavailable')
  })

  it('keeps only a plain reason from error=', () => {
    expect(parseErrorHint('expired')).toBe('expired')
    expect(parseErrorHint('<script>')).toBeUndefined()
    expect(parseErrorHint('x'.repeat(40))).toBeUndefined()
  })

  it('restores the stored request, re-checking where it may go back to', () => {
    expect(
      parsePendingConfirmation(
        JSON.stringify({
          id: 'r1',
          returnTo: '//evil.example',
          action: 'accept-invitation',
        }),
      ),
    ).toEqual({
      id: 'r1',
      returnTo: undefined,
      action: 'accept-invitation',
      mockScenario: undefined,
    })
    expect(parsePendingConfirmation('{"returnTo":"/x"}')).toBeNull()
    expect(parsePendingConfirmation('not json')).toBeNull()
    expect(parsePendingConfirmation(null)).toBeNull()
  })

  it('follows only a web address to the hosted page', () => {
    expect(safeHostedPageUrl('https://verify.example/h/1')).toBe(
      'https://verify.example/h/1',
    )
    expect(
      safeHostedPageUrl('/profile/confirm-identity/return?error=expired'),
    ).toBe('/profile/confirm-identity/return?error=expired')
    expect(safeHostedPageUrl('javascript:alert(1)')).toBeUndefined()
    expect(safeHostedPageUrl('//evil.example')).toBeUndefined()
    expect(safeHostedPageUrl(undefined)).toBeUndefined()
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
        errorCode: IDENTITY_ERROR_CODES.alreadyUsed,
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
    expect(
      stateFromError({
        statusCode: 429,
        errorCode: IDENTITY_ERROR_CODES.tooMany,
      }),
    ).toBe('too_many')
    expect(
      stateFromError({
        statusCode: 403,
        errorCode: IDENTITY_ERROR_CODES.roleAccount,
      }),
    ).toBe('role_account')
    expect(
      stateFromError({
        statusCode: 401,
        errorCode: IDENTITY_ERROR_CODES.sessionRequired,
      }),
    ).toBe('lost')
    expect(stateFromError({ statusCode: 404 })).toBe('lost')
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
    expect(blockedActionFromRequest('post', '/platform/designations')).toBe(
      'manage-designation',
    )
    expect(
      blockedActionFromRequest('post', '/platform/designations/0b6f/approve'),
    ).toBe('manage-designation')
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
      'Bhutan NDI Studio will ask your NDI wallet for your name and citizenship ID. We keep your name and a protected reference to your citizenship ID, so this account can only ever be yours.',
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
      'Nothing has been accepted. Your invitation is still waiting.',
    )
    expect(safetyLine.invite).toBe('Your invitation hasn’t been sent.')
  })

  it('shows the verified name on success, and never names the other account', () => {
    expect(confirmIdentityText.success('Karma Wangmo')).toBe(
      'Confirmed as Karma Wangmo.',
    )
    expect(confirmIdentityText.alreadyUsed).toBe(
      'This identity is already linked to another account.',
    )
  })

  it('says what a passport or work permit means, and what having no wallet means, in the spec’s words', () => {
    expect(confirmIdentityText.notCitizenshipId).toBe(
      'This needs your citizenship ID. A passport or work permit can’t be used here. Nothing was saved.',
    )
    expect(confirmIdentityText.noWallet).toBe(
      'You need the NDI wallet app for this — there’s no other way to confirm your identity.',
    )
    expect(confirmIdentityText.whoToAskAdmin).toBe(
      'If you need help, ask another Platform Admin or NDI support.',
    )
    expect(confirmIdentityText.whoToAskOfficial).toBe(
      'If you need help, ask NDI support.',
    )
  })
})
