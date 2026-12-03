import { describe, expect, it } from 'vitest'

import { confirmIdentityHref } from './invitationMessages'

const query = (href: string): URLSearchParams =>
  new URL(href, 'https://studio.test').searchParams

describe('confirmIdentityHref', () => {
  it('goes to the confirm-identity screen with the way back', () => {
    const href = confirmIdentityHref('/platform/approvals', 'approve')
    expect(href.startsWith('/profile/confirm-identity?')).toBe(true)
    expect(query(href).get('returnTo')).toBe('/platform/approvals')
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
