import { describe, expect, it } from 'vitest'
import { getDesignation, proposeDesignation } from './designationApi'
import { makeDesignation } from './designationMock'

describe('the official on a designation', () => {
  it('is kept with the proposal, and the owner who must accept is that person', async () => {
    const proposed = await proposeDesignation({
      organisationId: 'org-moice',
      official: { name: 'Dorji Tshering', email: 'dorji@moice.gov.bt' },
      scope: [{ entityType: 'Importers', credentialType: 'Import Licence' }],
      legalBasis: 'Trade licensing',
      legalReference: '',
    })
    expect(proposed.ok).toBe(true)
    if (!proposed.ok) {
      return
    }
    expect(proposed.value.official).toEqual({
      name: 'Dorji Tshering',
      email: 'dorji@moice.gov.bt',
    })
    expect(proposed.value.ownerName).toBe('Dorji Tshering')

    const read = await getDesignation(proposed.value.id)
    expect(read.ok && read.value.official?.email).toBe('dorji@moice.gov.bt')
  })

  it('has a sample official on every sample designation', () => {
    const sample = makeDesignation({
      id: 'x',
      organisation: { id: 'o', name: 'An authority' },
      scope: [],
      status: 'PENDING',
      ownerName: 'Sonam Lhamo',
    })
    expect(sample.official).toEqual({
      name: 'Sonam Lhamo',
      email: 'sonam.lhamo@example.bt',
    })
  })
})
