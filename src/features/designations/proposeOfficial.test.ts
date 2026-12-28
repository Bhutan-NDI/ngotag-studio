import { describe, expect, it } from 'vitest'
import { makeDesignation } from './designationMock'

describe('the official on a designation', () => {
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
