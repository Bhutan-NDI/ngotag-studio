import {
  SIGN_UP_DISABLED_CODE,
  arrivedFromInvitation,
  isSignUpDisabledFailure,
  selfServiceSignUpEnabled,
  showsInvitationOnlyFor,
  signUpClosedFor,
  signUpLinkFor,
} from './signUpAvailability'
import { describe, expect, it } from 'vitest'

describe('selfServiceSignUpEnabled', () => {
  it('is on unless the setting says "false"', () => {
    expect(selfServiceSignUpEnabled('true')).toBe(true)
    expect(selfServiceSignUpEnabled('')).toBe(true)
    expect(selfServiceSignUpEnabled('anything else')).toBe(true)
    expect(selfServiceSignUpEnabled('false')).toBe(false)
    expect(selfServiceSignUpEnabled(' FALSE ')).toBe(false)
  })
})

describe('arrivedFromInvitation', () => {
  it('counts a colleague invitation', () => {
    expect(arrivedFromInvitation({ invitationId: 'inv-1' })).toBe(true)
  })

  it('counts a return to an agency or admin invitation', () => {
    expect(
      arrivedFromInvitation({ redirectTo: '/organisation-invitations/abc' }),
    ).toBe(true)
  })

  it('does not count anything else', () => {
    expect(arrivedFromInvitation({})).toBe(false)
    expect(
      arrivedFromInvitation({ redirectTo: null, invitationId: null }),
    ).toBe(false)
    expect(arrivedFromInvitation({ redirectTo: '/marketplace/landing' })).toBe(
      false,
    )
    expect(
      arrivedFromInvitation({
        redirectTo: 'https://evil.test/organisation-invitations/x',
      }),
    ).toBe(false)
  })
})

describe('signUpClosedFor', () => {
  it('shows the invitation-only state to a visitor when sign-up is off', () => {
    expect(signUpClosedFor({}, 'false')).toBe(true)
  })

  it('lets either kind of invitee through when sign-up is off', () => {
    expect(signUpClosedFor({ invitationId: 'inv-1' }, 'false')).toBe(false)
    expect(
      signUpClosedFor({ redirectTo: '/organisation-invitations/abc' }, 'false'),
    ).toBe(false)
  })

  it('changes nothing when sign-up is on', () => {
    expect(signUpClosedFor({}, 'true')).toBe(false)
    expect(signUpClosedFor({ invitationId: 'inv-1' }, 'true')).toBe(false)
  })
})

describe('signUpLinkFor', () => {
  const invitation = '/organisation-invitations/abc'

  it('is the plain sign-up page when sign-up is on', () => {
    expect(signUpLinkFor({}, 'true')).toBe('/sign-up')
  })

  it('keeps the marketplace round trip as before', () => {
    expect(
      signUpLinkFor(
        { redirectTo: '/marketplace/landing?x=1', clientAlias: 'studio' },
        'true',
      ),
    ).toBe(
      `/sign-up?redirectTo=${encodeURIComponent('/marketplace/landing?x=1')}&clientAlias=studio`,
    )
  })

  it('carries an invitation return, so the invitee is recognised', () => {
    expect(signUpLinkFor({ redirectTo: invitation }, 'true')).toBe(
      `/sign-up?redirectTo=${encodeURIComponent(invitation)}`,
    )
    expect(signUpLinkFor({ redirectTo: invitation }, 'false')).toBe(
      `/sign-up?redirectTo=${encodeURIComponent(invitation)}`,
    )
  })

  it('is hidden when sign-up is off, except on the way back to an invitation', () => {
    expect(signUpLinkFor({}, 'false')).toBeNull()
    expect(
      signUpLinkFor(
        { redirectTo: '/marketplace/landing', clientAlias: 'studio' },
        'false',
      ),
    ).toBeNull()
    expect(signUpLinkFor({ redirectTo: '/invitations' }, 'false')).toBeNull()
  })
})

describe('isSignUpDisabledFailure', () => {
  it('recognises the platform refusing because sign-up is off', () => {
    expect(
      isSignUpDisabledFailure({
        kind: 'http',
        statusCode: 403,
        codes: ['Forbidden', SIGN_UP_DISABLED_CODE],
      }),
    ).toBe(true)
  })

  it('ignores every other failure', () => {
    expect(
      isSignUpDisabledFailure({ kind: 'http', statusCode: 409, codes: [] }),
    ).toBe(false)
    expect(isSignUpDisabledFailure({ kind: 'network' })).toBe(false)
  })
})

describe('showsInvitationOnlyFor', () => {
  const refused = {
    kind: 'http' as const,
    statusCode: 403,
    codes: [SIGN_UP_DISABLED_CODE],
  }

  it('shows the page when an uninvited person is refused', () => {
    expect(showsInvitationOnlyFor(refused, {})).toBe(true)
    expect(showsInvitationOnlyFor(refused, { redirectTo: '/x' })).toBe(true)
  })

  it('never shows it to someone who came from an invitation', () => {
    expect(showsInvitationOnlyFor(refused, { invitationId: 'abc' })).toBe(false)
    expect(
      showsInvitationOnlyFor(refused, {
        redirectTo: '/organisation-invitations/abc',
      }),
    ).toBe(false)
  })

  it('does not treat any other failure as the invitation-only state', () => {
    expect(
      showsInvitationOnlyFor({ kind: 'http', statusCode: 409, codes: [] }, {}),
    ).toBe(false)
    expect(showsInvitationOnlyFor({ kind: 'network' }, {})).toBe(false)
  })
})
