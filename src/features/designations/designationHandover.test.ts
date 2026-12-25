import {
  approveDesignation,
  declineOwnershipSample,
  getDesignation,
  takeOwnershipSample,
  withdrawDesignation,
} from './designationApi'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  isSampleOrganisation,
  makeDesignation,
  mockStore,
} from './designationMock'
import { messageFor } from './DesignationParts'
import { stageOf } from './designationContract'

const base = {
  id: 'd1',
  organisation: { id: 'o1', name: 'Sample Authority' },
  scope: [{ entityType: 'Company', credentialType: 'Certificate' }],
}
const person = { id: 'p2', name: 'Someone' }

describe('the Kind E ownership handover (FLOW-ORG-02 A1a)', () => {
  beforeEach(() => mockStore.reset())

  it('waits for the official once approved, and not before', () => {
    const approved = makeDesignation({
      ...base,
      status: 'PENDING',
      approvedBy: person,
      ownershipTakenAt: null,
    })
    expect(stageOf(approved)).toBe('AWAITING_OWNERSHIP')
    expect(
      stageOf({ ...approved, ownershipTakenAt: '2026-12-20T10:00:00.000Z' }),
    ).toBe('AWAITING_AUTHORITY')
    // Kind N has no handover: the new organisation's owner decides.
    expect(stageOf({ ...approved, kind: 'N' })).toBe('AWAITING_AUTHORITY')
  })

  it('sends a Kind E approval to the official first (E15)', async () => {
    const result = await approveDesignation('dsg-moice')
    expect(result.ok && stageOf(result.value)).toBe('AWAITING_OWNERSHIP')
  })

  it('moves on to the organisation once the official takes ownership', async () => {
    const result = await takeOwnershipSample('dsg-bicma')
    expect(result.ok && stageOf(result.value)).toBe('AWAITING_AUTHORITY')
    expect(result.ok && result.value.ownerName).toBe('Sonam Choden')
  })

  it('ends the designation when the official declines (E14)', async () => {
    const result = await declineOwnershipSample('dsg-bicma')
    expect(result.ok).toBe(true)
    if (!result.ok) {
      return
    }
    expect(stageOf(result.value)).toBe('WITHDRAWN')
    expect(result.value.ownershipDeclinedAt).not.toBeNull()
    expect(result.value.withdrawnBy?.name).toBe('Sonam Choden')
  })

  it('can be withdrawn while it waits for the official', async () => {
    const result = await withdrawDesignation('dsg-bicma', 'Wrong official')
    expect(result.ok && result.value.status).toBe('WITHDRAWN')
    expect(result.ok && result.value.ownershipDeclinedAt).toBeNull()
  })

  it('refuses the sample answers once the wait is over', async () => {
    await takeOwnershipSample('dsg-bicma')
    const again = await declineOwnershipSample('dsg-bicma')
    expect(again.ok).toBe(false)
  })

  it('has samples for a declined handover and a delisting (E14, E20)', async () => {
    const declined = await getDesignation('dsg-postal')
    expect(declined.ok && declined.value.ownershipDeclinedAt).toBeTruthy()
    const delisted = await getDesignation('dsg-standards')
    expect(delisted.ok && delisted.value.delistedAt).toBeTruthy()
  })
})

describe('which addresses show samples', () => {
  it('only a sample organisation, never a real id or nonsense', () => {
    expect(isSampleOrganisation('org-bicma')).toBe(true)
    expect(isSampleOrganisation('3fa85f64-5717-4562-b3fc-2c963f66afa6')).toBe(
      false,
    )
    expect(isSampleOrganisation('')).toBe(false)
    expect(isSampleOrganisation(null)).toBe(false)
  })
})

describe('a refused decision', () => {
  it('names the official for an existing organisation, the owner otherwise', () => {
    expect(messageFor('NOT_ALLOWED', 'official')).toContain(
      'official NDI named',
    )
    expect(messageFor('NOT_ALLOWED')).toContain('owner of your organisation')
  })
})
