import { confirmIdentityHref, returnPathOf } from './invitationMessages'
import { describe, expect, it } from 'vitest'

const query = (href: string): URLSearchParams =>
  new URL(href, 'https://studio.test').searchParams

describe('confirmIdentityHref', () => {
  it('goes to the confirm-identity screen with the way back', () => {
    const href = confirmIdentityHref('/platform/approvals', 'approve')
    expect(href.startsWith('/profile/confirm-identity?')).toBe(true)
    expect(query(href).get('returnTo')).toBe('/platform/approvals')
  })

  it('keeps the query string on the way back, whole', () => {
    const back = returnPathOf(
      '/platform/invitations/new',
      '?kind=ORGANISATION&replaces=abc&orgName=A%20%26%20B',
    )
    expect(back).toBe(
      '/platform/invitations/new?kind=ORGANISATION&replaces=abc&orgName=A%20%26%20B',
    )
    const href = confirmIdentityHref(back, 'create')
    expect(query(href).get('returnTo')).toBe(back)
  })

  it('adds nothing when there is no query string', () => {
    expect(returnPathOf('/platform/approvals', '')).toBe('/platform/approvals')
    expect(returnPathOf('/platform/approvals', '?')).toBe('/platform/approvals')
  })

  it('uses the action names the confirm-identity screen accepts', () => {
    expect(query(confirmIdentityHref('/x', 'create')).get('action')).toBe(
      'invite',
    )
    expect(query(confirmIdentityHref('/x', 'approve')).get('action')).toBe(
      'approve-invitation',
    )
    expect(query(confirmIdentityHref('/x', 'accept')).get('action')).toBe(
      'accept-invitation',
    )
  })
})
