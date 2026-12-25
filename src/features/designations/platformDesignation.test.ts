import {
  type Names,
  type PlatformDesignationRow,
  isPlatformId,
  isSampleId,
  legalBasisText,
  toAdminDesignation,
} from './platformDesignation'
import { describe, expect, it } from 'vitest'
import { isProposer, stageOf } from './designationContract'

import { MAX_LEGAL_BASIS } from '@/features/platformInvitations/invitationContract'
import { SCOPE_CHOICES } from '@/features/platformInvitations/scopeOptions'
import { proposeErrors } from './proposeValidation'
import { scopeOptionsFrom } from './scopeOptions'

const ORG = '3fa85f64-5717-4562-b3fc-2c963f66afa6'

const row: PlatformDesignationRow = {
  id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
  kind: 'EXISTING_ORGANISATION',
  status: 'PENDING',
  orgId: ORG,
  legalBasis: 'The Act (Reference: 1)',
  scope: [
    { entityType: 'Courier services', credentialType: 'Courier Licence' },
  ],
  createdBy: 'admin-1',
  createDateTime: '2026-12-25T06:00:00.000Z',
  approvedBy: null,
  approvedAt: null,
  acceptedBy: null,
  acceptedAt: null,
  officialEmail: 'official@agency.example',
  officialName: 'Sample Official',
  infoRequestedBy: null,
  infoRequestedAt: null,
  infoRequest: null,
  infoResponse: null,
  activatedAt: null,
  withdrawnBy: null,
  withdrawnAt: null,
  withdrawReason: null,
  reason: null,
}
const names: Names = {
  viewerId: 'admin-1',
  organisations: new Map([[ORG, 'Sample Authority']]),
  invited: new Map(),
  administrators: new Map([['admin-2', 'Second Admin']]),
}
const approved: PlatformDesignationRow = {
  ...row,
  approvedBy: 'admin-2',
  approvedAt: '2026-12-25T07:00:00.000Z',
}
const at = '2026-12-25T08:00:00.000Z'

describe('toAdminDesignation', () => {
  it('names the viewer, the organisation and the official', () => {
    const designation = toAdminDesignation(row, names)
    expect(stageOf(designation)).toBe('AWAITING_APPROVAL')
    expect(designation.proposedBy).toEqual({ id: 'admin-1', name: 'You' })
    expect(isProposer(designation, 'admin-1')).toBe(true)
    expect(isProposer(designation, 'admin-2')).toBe(false)
    expect(designation.organisation.name).toBe('Sample Authority')
    expect(designation.organisationUnnamed).toBe(false)
    expect(designation.official?.email).toBe('official@agency.example')
  })

  it('names a new organisation as the one that accepted', () => {
    const designation = toAdminDesignation(
      {
        ...approved,
        kind: 'NEW_ORGANISATION',
        officialEmail: null,
        officialName: null,
        acceptedBy: 'someone',
        acceptedAt: at,
      },
      names,
    )
    expect(designation.acceptedBy?.name).toBe('Sample Authority')
  })

  it('says so when nobody could name the organisation or the person', () => {
    const designation = toAdminDesignation(row, {
      ...names,
      viewerId: 'admin-3',
      organisations: new Map(),
    })
    expect(designation.organisationUnnamed).toBe(true)
    expect(designation.organisation).toEqual({
      id: ORG,
      name: 'Organisation 3fa85f64',
    })
    expect(designation.proposedBy.name).toBe('Another administrator')
  })

  it('uses the platform’s own names first, once it sends them', () => {
    const designation = toAdminDesignation(
      { ...approved, organisationName: 'From platform', approvedByName: 'A B' },
      names,
    )
    expect(designation.organisation.name).toBe('From platform')
    expect(designation.approvedBy?.name).toBe('A B')
  })

  it('doesn’t claim to know whether the official has taken ownership', () => {
    const waiting = toAdminDesignation(approved, names)
    expect(stageOf(waiting)).toBe('AWAITING_OWNERSHIP')
    expect(waiting.ownershipUnknown).toBe(true)
    expect(waiting.approvedBy?.name).toBe('Second Admin')

    const accepted = toAdminDesignation(
      { ...approved, acceptedBy: 'official-1', acceptedAt: at },
      names,
    )
    expect(stageOf(accepted)).toBe('AWAITING_ACTIVATION')
    expect(accepted.ownershipUnknown).toBe(false)
    expect(accepted.acceptedBy?.name).toBe('Sample Official')
  })

  it('names a new organisation from its invitation', () => {
    const invited: PlatformDesignationRow = {
      ...row,
      kind: 'NEW_ORGANISATION',
      orgId: null,
      officialName: null,
      officialEmail: null,
    }
    expect(toAdminDesignation(invited, names).organisation.name).toBe(
      'A new organisation',
    )
    const found = toAdminDesignation(invited, {
      ...names,
      invited: new Map([[row.id, 'New Authority']]),
    })
    expect(found.kind).toBe('N')
    expect(found.organisation.name).toBe('New Authority')
    expect(found.ownershipUnknown).toBe(false)
  })

  it('tells the ways it can end apart', () => {
    const end = (
      withdrawReason: string,
      withdrawnBy: string | null,
      reason: string | null,
    ): ReturnType<typeof toAdminDesignation> =>
      toAdminDesignation(
        {
          ...approved,
          status: 'WITHDRAWN',
          withdrawnAt: at,
          withdrawReason,
          withdrawnBy,
          reason,
        },
        names,
      )
    const refused = end('REFUSED', 'admin-2', 'No basis')
    expect(refused.refused).toBe(true)
    expect(refused.withdrawnBy?.name).toBe('Second Admin')

    const byNdi = end('WITHDRAWN_BY_NDI', 'admin-2', 'Wrong official')
    expect(byNdi.refused).toBe(false)
    expect(byNdi.withdrawReason).toBe('Wrong official')

    const declined = end('DECLINED', 'official-1', 'Not us')
    expect(declined.declinedByAuthority).toBe(true)
    expect(declined.withdrawnBy?.name).toBe('Sample Official')

    const handover = end('HANDOVER_DECLINED', 'official-1', null)
    expect(handover.ownershipDeclinedAt).toBe(at)
    expect(handover.declinedByAuthority).toBe(false)

    const expired = end('INVITATION_EXPIRED', null, null)
    expect(expired.withdrawnBy).toBeNull()
    expect(expired.withdrawReason).toBe(
      'the organisation’s invitation expired.',
    )
  })

  it('carries the question and the proposer’s reply', () => {
    const asked = {
      ...row,
      infoRequestedBy: 'admin-2',
      infoRequestedAt: at,
      infoRequest: 'Which Act?',
    }
    expect(toAdminDesignation(asked, names).infoRequest).toEqual({
      by: { id: 'admin-2', name: 'Second Admin' },
      question: 'Which Act?',
      at,
      answer: null,
    })
    expect(
      toAdminDesignation({ ...asked, infoResponse: 'The first' }, names)
        .infoRequest?.answer,
    ).toBe('The first')
  })
})

describe('the legal basis', () => {
  it('is sent as one text with its reference', () => {
    expect(legalBasisText(' The Act ', ' 12/3 ')).toBe(
      'The Act (Reference: 12/3)',
    )
    expect(legalBasisText('The Act', ' ')).toBe('The Act')
  })

  it('is refused here when the two together are too long for the platform', () => {
    const fields = {
      organisationId: ORG,
      officialName: 'A',
      officialEmail: 'a@agency.example',
      scopeCount: 1,
      legalBasis: 'x'.repeat(MAX_LEGAL_BASIS),
    }
    expect(proposeErrors(fields)).toEqual({})
    expect(proposeErrors({ ...fields, legalReference: 'R' })).toHaveProperty(
      'legalBasis',
    )
  })
})

describe('ids', () => {
  it('tells a platform id from a sample and from neither', () => {
    expect(isPlatformId(row.id)).toBe(true)
    expect(isPlatformId('dsg-moice')).toBe(false)
    expect(isPlatformId('nonsense')).toBe(false)
    expect(isSampleId('dsg-moice')).toBe(true)
    expect(isSampleId(row.id)).toBe(false)
  })
})

describe('scopeOptionsFrom', () => {
  it('marks an entity type an active designation holds, and only that one', () => {
    const active = toAdminDesignation(
      { ...approved, status: 'ACTIVE', scope: [SCOPE_CHOICES[0]] },
      names,
    )
    const pending = toAdminDesignation(
      { ...row, scope: [SCOPE_CHOICES[1]] },
      names,
    )
    const held = scopeOptionsFrom([active, pending]).filter((o) => o.heldBy)
    expect(held).toEqual([
      {
        entityType: 'PRIVATE_LIMITED_COMPANY',
        credentialType: 'CompanyRegistration',
        heldBy: 'Sample Authority',
      },
    ])
  })
})
