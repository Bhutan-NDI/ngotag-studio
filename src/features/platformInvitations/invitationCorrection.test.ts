import { describe, expect, it } from 'vitest'
import type { OrganisationInvitation } from './invitationContract'
import { correctionQuery } from './invitationCorrection'
import { knownScopeKeys } from './scopeOptions'

const base = {
  id: 'inv-1',
  orgName: 'Ministry of Trade',
  registrationNumber: null,
  purpose: 'FOUNDATIONAL_ISSUER',
  purposeNote: null,
} as OrganisationInvitation

describe('correctionQuery', () => {
  it('keeps the designation’s legal basis and scope for a foundational issuer', () => {
    const query = new URLSearchParams(
      correctionQuery({
        ...base,
        designation: {
          id: 'dsg-1',
          status: 'PENDING',
          legalBasis: 'Trade licensing, Act 12 of 2026',
          scope: [
            {
              entityType: 'PRIVATE_LIMITED_COMPANY',
              credentialType: 'CompanyRegistration',
            },
          ],
        },
      }),
    )
    expect(query.get('replaces')).toBe('inv-1')
    expect(query.get('legalBasis')).toBe('Trade licensing, Act 12 of 2026')
    expect(knownScopeKeys(query.getAll('scope'))).toEqual([
      'PRIVATE_LIMITED_COMPANY|CompanyRegistration',
    ])
  })

  it('adds nothing about a designation when the invitation has none', () => {
    const query = new URLSearchParams(
      correctionQuery({ ...base, purpose: 'BUSINESS_REGISTRATION' }),
    )
    expect(query.has('legalBasis')).toBe(false)
    expect(query.has('scope')).toBe(false)
  })
})
