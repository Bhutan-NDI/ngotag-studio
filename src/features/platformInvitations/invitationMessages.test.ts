import {
  confirmIdentityHref,
  returnPathOf,
  sentOutcome,
} from './invitationMessages'
import { describe, expect, it } from 'vitest'
import type { CreateInvitationResult } from './invitationContract'
import { invitationCopy } from '@/config/copy/invitations'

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

describe('sentOutcome', () => {
  const copy = invitationCopy.invite
  const result = (
    over: Partial<CreateInvitationResult> & { status?: string } = {},
  ): CreateInvitationResult => {
    const { status = 'PENDING', ...rest } = over
    return {
      invitation: {
        email: 'someone@example.com',
        status,
      } as CreateInvitationResult['invitation'],
      created: true,
      ...rest,
    }
  }

  it('says an open invitation already exists', () => {
    const out = sentOutcome(result({ created: false }))
    expect(out.title).toBe(copy.alreadyLiveTitle)
    expect(out.tone).toBe('success')
  })

  it('says it is waiting for a second administrator', () => {
    const out = sentOutcome(result({ status: 'PENDING_APPROVAL' }))
    expect(out.title).toBe(copy.sentQueuedTitle)
    expect(out.message).toBe(copy.sentQueued)
  })

  it('says it was sent', () => {
    const out = sentOutcome(result({ delivered: true }))
    expect(out.title).toBe(copy.sentDeliveredTitle)
    expect(out.tone).toBe('success')
  })

  it('says it was recorded but not delivered, as a warning', () => {
    const out = sentOutcome(result({ delivered: false }))
    expect(out.title).toBe(copy.sentNotDeliveredTitle)
    expect(out.tone).toBe('danger')
    expect(out.message).toBe(copy.sentNotDelivered('someone@example.com'))
  })
})
