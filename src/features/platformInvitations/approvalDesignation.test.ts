import { describe, expect, it } from 'vitest'
import type { OrganisationInvitation } from './invitationContract'
import { approvalDesignation } from './approvalDesignation'

const base = {
  id: 'inv-1',
  kind: 'ORGANISATION',
  orgName: 'Ministry of Trade',
  purpose: 'FOUNDATIONAL_ISSUER',
} as OrganisationInvitation

const designation = {
  id: 'dsg-1',
  status: 'PENDING',
  legalBasis: 'Trade licensing, Act 12 of 2026',
  scope: [
    {
      entityType: 'PRIVATE_LIMITED_COMPANY',
      credentialType: 'CompanyRegistration',
    },
    { entityType: 'SOMETHING_NEW', credentialType: 'SomeCredential' },
  ],
}

describe('approvalDesignation', () => {
  it('gives the scope in words and the legal basis for a foundational issuer', () => {
    expect(approvalDesignation({ ...base, designation })).toEqual({
      state: 'recorded',
      // A pair that isn't on the list keeps its identifiers instead of vanishing.
      lines: [
        'Private limited companies — Company registration',
        'SOMETHING_NEW — SomeCredential',
      ],
      legalBasis: 'Trade licensing, Act 12 of 2026',
    })
  })

  it('says it is missing when the platform holds no designation for it', () => {
    expect(approvalDesignation({ ...base, designation: null })).toEqual({
      state: 'missing',
    })
    expect(approvalDesignation(base)).toEqual({ state: 'missing' })
  })

  it('has nothing for another purpose or for an administrator', () => {
    expect(
      approvalDesignation({
        ...base,
        purpose: 'BUSINESS_REGISTRATION',
        designation,
      }),
    ).toEqual({ state: 'none' })
    expect(approvalDesignation({ ...base, kind: 'PLATFORM_ADMIN' })).toEqual({
      state: 'none',
    })
  })
})
