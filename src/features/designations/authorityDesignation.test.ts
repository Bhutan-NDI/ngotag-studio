import {
  type AuthorityDesignationView,
  problemOf,
  toDesignation,
} from './authorityDesignation'
import { describe, expect, it } from 'vitest'
import { isShownToAuthority, stageOf } from './designationContract'

/** A new organisation that has registered: accepted by its invitation, access not granted. */
const view: AuthorityDesignationView = {
  id: 'd1',
  kind: 'NEW_ORGANISATION',
  status: 'PENDING',
  orgId: 'o1',
  organisationName: 'Sample Authority',
  scope: [{ entityType: 'Companies', credentialType: 'Certificate' }],
  legalBasis: 'Sample Act, section 4',
  createDateTime: '2026-12-20T09:00:00.000Z',
  proposedByName: 'First Admin',
  approvedByName: 'Second Admin',
  approvedAt: '2026-12-21T09:00:00.000Z',
  acceptedBy: 'u1',
  acceptedAt: '2026-12-22T09:00:00.000Z',
  activatedAt: null,
  withdrawnAt: null,
  withdrawReason: null,
  reason: null,
  ndiAccessGranted: false,
  viewerIsOwner: true,
  viewerIdentityConfirmed: true,
}

describe('toDesignation', () => {
  it('asks a new organisation for NDI’s access, then waits for NDI', () => {
    expect(stageOf(toDesignation(view))).toBe('AWAITING_AUTHORITY')
    expect(stageOf(toDesignation({ ...view, ndiAccessGranted: true }))).toBe(
      'AWAITING_ACTIVATION',
    )
  })

  it('asks an existing organisation to accept, even if NDI already has access', () => {
    const existing = toDesignation({
      ...view,
      kind: 'EXISTING_ORGANISATION',
      acceptedBy: null,
      acceptedAt: null,
      ndiAccessGranted: true,
    })
    expect(existing.kind).toBe('E')
    expect(stageOf(existing)).toBe('AWAITING_AUTHORITY')
  })

  it('carries who proposed and approved it, the scope and the legal basis', () => {
    const designation = toDesignation(view)
    expect(designation.organisation).toEqual({
      id: 'o1',
      name: 'Sample Authority',
    })
    expect(designation.proposedBy.name).toBe('First Admin')
    expect(designation.approvedBy?.name).toBe('Second Admin')
    expect(designation.scope).toEqual(view.scope)
    expect(designation.legalBasis).toBe('Sample Act, section 4')
  })

  it('stays designated when NDI’s access is removed', () => {
    const active = { ...view, status: 'ACTIVE' as const }
    const removed = toDesignation({ ...active, ndiAccessGranted: false })
    expect(stageOf(removed)).toBe('ACTIVE')
    expect(removed.ndiAccess).toBe('REMOVED')
    expect(toDesignation({ ...active, ndiAccessGranted: true }).ndiAccess).toBe(
      'GRANTED',
    )
  })

  it('takes whether the viewer can decide from the platform', () => {
    expect(
      toDesignation({
        ...view,
        viewerIsOwner: false,
        viewerIdentityConfirmed: false,
      }).viewer,
    ).toEqual({ isOwner: false, identityConfirmed: false })
  })

  it('tells the organisation’s own decline from NDI’s withdrawal', () => {
    const ended = {
      ...view,
      status: 'WITHDRAWN' as const,
      withdrawnAt: '2026-12-23T09:00:00.000Z',
      reason: 'Not our role',
    }
    const declined = toDesignation({ ...ended, withdrawReason: 'DECLINED' })
    expect(declined.declinedByAuthority).toBe(true)
    expect(declined.withdrawReason).toBe('Not our role')

    const withdrawn = toDesignation({
      ...ended,
      withdrawReason: 'WITHDRAWN_BY_NDI',
    })
    expect(withdrawn.declinedByAuthority).toBe(false)
    expect(withdrawn.ownershipDeclinedAt).toBeNull()

    const handover = toDesignation({
      ...ended,
      withdrawReason: 'HANDOVER_DECLINED',
      reason: null,
    })
    expect(handover.ownershipDeclinedAt).toBe(ended.withdrawnAt)

    // A handover its official declined was never the organisation's (E14).
    expect(isShownToAuthority(declined)).toBe(true)
    expect(isShownToAuthority(withdrawn)).toBe(true)
    expect(isShownToAuthority(handover)).toBe(false)
  })

  it('shows the organisation a designation from the approval on', () => {
    const designation = toDesignation(view)
    expect(isShownToAuthority(designation)).toBe(true)
    expect(isShownToAuthority({ ...designation, status: 'ACTIVE' })).toBe(true)
    expect(isShownToAuthority({ ...designation, approvedBy: null })).toBe(false)
    expect(
      isShownToAuthority({ ...designation, kind: 'E', ownershipTakenAt: null }),
    ).toBe(false)
  })
})

describe('problemOf', () => {
  const http = (
    statusCode: number,
    ...codes: string[]
  ): Parameters<typeof problemOf>[0] => ({ kind: 'http', statusCode, codes })

  it('reads the platform’s code before the status', () => {
    expect(problemOf(http(403, 'IDENTITY_NOT_CONFIRMED'))).toBe(
      'IDENTITY_NOT_CONFIRMED',
    )
    expect(problemOf(http(503, 'NDI_PRINCIPAL_NOT_CONFIGURED'))).toBe(
      'NDI_NOT_READY',
    )
    expect(problemOf(http(503, 'NDI_ACCESS_NOT_ACCEPTED'))).toBe(
      'NDI_NOT_ACCEPTED',
    )
    expect(problemOf(http(403, 'NOT_AN_OWNER'))).toBe('NOT_ALLOWED')
    expect(problemOf(http(403, 'SELF_APPROVAL'))).toBe('SELF_APPROVAL')
    expect(problemOf(http(403, 'PROTECTED_ORGANISATION'))).toBe(
      'PROTECTED_ORGANISATION',
    )
  })

  it('falls back to the status', () => {
    expect(problemOf(http(400))).toBe('INVALID')
    expect(problemOf(http(403))).toBe('NOT_ALLOWED')
    expect(problemOf(http(404, 'NOT_FOUND'))).toBe('NOT_FOUND')
    expect(problemOf(http(409, 'WRONG_STATE'))).toBe('WRONG_STATE')
    expect(problemOf(http(500))).toBe('UNREACHABLE')
    expect(problemOf({ kind: 'network' })).toBe('UNREACHABLE')
  })
})
