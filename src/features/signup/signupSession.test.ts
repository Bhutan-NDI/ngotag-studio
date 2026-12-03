import { describe, expect, it } from 'vitest'

import { signUpHref } from './signupSession'

describe('signUpHref', () => {
  it('goes back to the plain form with nothing to carry', () => {
    expect(signUpHref({}, 'a@example.com')).toBe('/sign-up')
  })

  it('carries the marketplace origin without the address', () => {
    expect(
      signUpHref(
        { redirectTo: '/marketplace/landing', clientAlias: 'ndi' },
        'a@example.com',
      ),
    ).toBe('/sign-up?redirectTo=%2Fmarketplace%2Flanding&clientAlias=ndi')
  })

  it("carries an invitee's address so the invitation check still runs", () => {
    const href = signUpHref({ invitationId: 'inv-1' }, 'a+b@example.com')
    const params = new URL(href, 'http://x').searchParams
    expect(params.get('invitationId')).toBe('inv-1')
    expect(params.get('email')).toBe('a+b@example.com')
  })

  it('has no address to carry when the invitee has none', () => {
    expect(signUpHref({ invitationId: 'inv-1' }, null)).toBe(
      '/sign-up?invitationId=inv-1',
    )
  })
})
