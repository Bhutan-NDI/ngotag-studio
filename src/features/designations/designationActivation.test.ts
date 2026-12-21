import {
  acceptDesignation,
  getDesignation,
  rerunActivation,
} from './designationApi'
import { beforeEach, describe, expect, it } from 'vitest'
import { mockStore } from './designationMock'
import { registryAllowsRerun } from './designationContract'

describe('SCR-DSG-04, v0.9', () => {
  beforeEach(() => mockStore.reset())

  it('names each account above member when P8 fails (E16)', async () => {
    const result = await getDesignation('dsg-housing')
    const p8 = result.ok
      ? result.value.activation?.find((check) => check.id === 'P8')
      : undefined
    expect(p8?.failure).toBe('E16')
    expect(p8?.accounts).toEqual([
      { name: 'Tshering Yangzom', role: 'Admin' },
      { name: 'Karma Dorji', role: 'Owner' },
    ])
  })

  it('switches on once the roles are put right and the checks re-run', async () => {
    const result = await rerunActivation('dsg-housing')
    expect(result.ok && result.value.status).toBe('ACTIVE')
    expect(
      result.ok && result.value.activation?.map((check) => check.id),
    ).toContain('P8')
    expect(result.ok && result.value.registry).toBeNull()
  })

  it('runs P8 for Kind E when the official accepts', async () => {
    const result = await acceptDesignation('dsg-cottage')
    expect(
      result.ok && result.value.activation?.some((check) => check.id === 'P8'),
    ).toBe(true)
  })

  it('has a sample for each Trust Registry outcome', async () => {
    const problems = await Promise.all(
      ['dsg-energy', 'dsg-telecom', 'dsg-mining', 'dsg-aviation'].map(
        async (id) => {
          const result = await getDesignation(id)
          return result.ok ? result.value.registry?.problem : undefined
        },
      ),
    )
    expect(problems).toEqual(['E17', 'E18', 'E19', 'E21'])
  })
})

describe('registryAllowsRerun', () => {
  it('offers a re-run only where the specification does', () => {
    expect(registryAllowsRerun(null)).toBe(true)
    expect(registryAllowsRerun({ problem: 'E17' })).toBe(false)
    expect(registryAllowsRerun({ problem: 'E18' })).toBe(false)
    expect(registryAllowsRerun({ problem: 'E19', reason: 'x' })).toBe(true)
    expect(registryAllowsRerun({ problem: 'E21' })).toBe(true)
  })
})
