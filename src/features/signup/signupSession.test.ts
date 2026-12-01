import { describe, expect, it } from 'vitest'
import { originQuery, pickOrigin, signInAfterSignUp } from './signupSession'

const params = (url: string): URLSearchParams =>
  new URL(url, 'https://studio.test').searchParams

describe('signInAfterSignUp', () => {
  it('sends a colleague invitee to their invitations', () => {
    const p = params(signInAfterSignUp('a@b.bt', { invitationId: 'inv-1' }))
    expect(p.get('redirectTo')).toBe('/invitations')
    expect(p.get('email')).toBe('a@b.bt')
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

describe('origin helpers', () => {
  it('keeps only the origin fields that are set', () => {
    const origin = pickOrigin(new URLSearchParams('redirectTo=%2Fx&other=1'))
    expect(origin).toEqual({ redirectTo: '/x' })
    expect(originQuery(origin)).toBe('?redirectTo=%2Fx')
    expect(originQuery({})).toBe('')
  })
})
