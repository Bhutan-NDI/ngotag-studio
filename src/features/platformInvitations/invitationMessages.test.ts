import type {
  CreateInvitationResult,
  InvitationStatus,
  OrganisationInvitation,
} from './invitationContract'
import {
  adminProblemMessage,
  confirmIdentityHref,
  returnPathOf,
  sentOutcome,
} from './invitationMessages'
import { describe, expect, it } from 'vitest'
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
  const invitation = (status: InvitationStatus): OrganisationInvitation => ({
    id: 'inv-1',
    createDateTime: '2026-12-10T00:00:00.000Z',
    createdBy: 'admin-1',
    kind: 'ORGANISATION',
    email: 'someone@example.com',
    status,
    orgName: 'Some Org',
    registrationNumber: null,
    purpose: 'FOUNDATIONAL_ISSUER',
    purposeNote: null,
    requiresApproval: status === 'PENDING_APPROVAL',
    approvedBy: null,
    approvedAt: null,
    approvalDeadline: null,
    rejectedBy: null,
    rejectedAt: null,
    rejectReason: null,
    infoRequestedBy: null,
    infoRequestedAt: null,
    infoRequest: null,
    infoRespondedAt: null,
    infoResponse: null,
    issuedByRoot: false,
    sentAt: null,
    lastSentAt: null,
    expiresAt: null,
    acceptedAt: null,
    declinedAt: null,
    revokedAt: null,
    voidedAt: null,
  })
  const result = (
    over: Partial<CreateInvitationResult> & { status?: InvitationStatus } = {},
  ): CreateInvitationResult => {
    const { status = 'PENDING', ...rest } = over
    return { invitation: invitation(status), created: true, ...rest }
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

describe('adminProblemMessage', () => {
  it('says why a scope naming too many credential types was refused', () => {
    expect(adminProblemMessage('SCOPE_TOO_MANY_CREDENTIAL_TYPES')).toBe(
      invitationCopy.errors.scopeTooMany,
    )
    expect(invitationCopy.errors.scopeTooMany).toContain('10 credential types')
  })
})
