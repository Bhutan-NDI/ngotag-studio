import { describe, expect, it } from 'vitest'
import {
  isInvitationReturn,
  originQuery,
  pickOrigin,
  signInAfterSignUp,
  signInForExistingAccount,
  signUpHref,
} from './signupSession'

const params = (url: string): URLSearchParams =>
  new URL(url, 'https://studio.test').searchParams

/** The address travels after the #, which a browser never sends to a server. */
const emailAfterHash = (url: string): string | null =>
  new URLSearchParams(new URL(url, 'https://studio.test').hash.slice(1)).get(
    'email',
  )

describe('signInAfterSignUp', () => {
  it('sends a colleague invitee to their invitations', () => {
    const url = signInAfterSignUp('a+b@b.bt', { invitationId: 'inv-1' })
    expect(params(url).get('redirectTo')).toBe('/invitations')
    expect(params(url).get('email')).toBeNull()
    expect(emailAfterHash(url)).toBe('a+b@b.bt')
  })

  it('keeps the marketplace round-trip', () => {
    const p = params(
      signInAfterSignUp('a@b.bt', {
        redirectTo: '/marketplace/landing?token=x',
        clientAlias: 'Studio',
      }),
    )
    expect(p.get('signup')).toBe('true')
    expect(p.get('redirectTo')).toBe('/marketplace/landing?token=x')
    expect(p.get('clientAlias')).toBe('Studio')
  })

  it('brings an agency or admin invitee back to their invitation (FLOW-ONB-02 A1)', () => {
    const p = params(
      signInAfterSignUp(null, { redirectTo: '/organisation-invitations/abc' }),
    )
    expect(p.get('redirectTo')).toBe('/organisation-invitations/abc')
    expect(p.get('email')).toBeNull()
    expect(p.get('signup')).toBeNull()
  })
})

describe('signInForExistingAccount', () => {
  it('keeps the address out of the query and the way back in it', () => {
    const url = signInForExistingAccount('a@b.bt', {
      redirectTo: '/organisation-invitations/abc',
    })
    expect(params(url).get('redirectTo')).toBe('/organisation-invitations/abc')
    expect(params(url).get('email')).toBeNull()
    expect(emailAfterHash(url)).toBe('a@b.bt')
  })

  it('needs no query when there is nowhere to go back to', () => {
    expect(signInForExistingAccount('a@b.bt', {})).toBe(
      '/sign-in#email=a%40b.bt',
    )
  })
})

describe('origin helpers', () => {
  it('keeps only the origin fields that are set', () => {
    const origin = pickOrigin(new URLSearchParams('redirectTo=%2Fx&other=1'))
    expect(origin).toEqual({ redirectTo: '/x' })
    expect(originQuery(origin)).toBe('?redirectTo=%2Fx')
    expect(originQuery({})).toBe('')
  })
})

describe('isInvitationReturn', () => {
  it('recognises a return to an agency or administrator invitation', () => {
    expect(isInvitationReturn('/organisation-invitations/abc')).toBe(true)
    expect(isInvitationReturn('/organisation-invitations/abc/accepted')).toBe(
      true,
    )
  })

  it('is not fooled by other paths, other origins or nothing', () => {
    expect(isInvitationReturn(null)).toBe(false)
    expect(isInvitationReturn('/marketplace/landing')).toBe(false)
    expect(isInvitationReturn('//evil.test/organisation-invitations/x')).toBe(
      false,
    )
    expect(
      isInvitationReturn('https://evil.test/organisation-invitations/x'),
    ).toBe(false)
  })
})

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
    const query = params(href)
    expect(query.get('invitationId')).toBe('inv-1')
    expect(query.get('email')).toBe('a+b@example.com')
  })

  it('has no address to carry when the invitee has none', () => {
    expect(signUpHref({ invitationId: 'inv-1' }, null)).toBe(
      '/sign-up?invitationId=inv-1',
    )
  })
})
