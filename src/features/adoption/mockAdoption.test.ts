import { beforeEach, describe, expect, it } from 'vitest'
import {
  mockAdopt,
  mockPauseNdiAccess,
  mockRaiseObjection,
  mockReadConsole,
  mockReadDraft,
  mockStopEntityType,
  mockWithdrawObjection,
  resetAdoptionMock,
} from './mockAdoption'

import type { AuthorityConsole } from './adoptionContract'

const consoleNow = async (): Promise<AuthorityConsole> => {
  const result = await mockReadConsole()
  if (!result.ok) {
    throw new Error('console failed')
  }
  return result.value
}

describe('adoption mock', () => {
  beforeEach(() => resetAdoptionMock())

  it('adopts a ready draft once, then refuses a second adoption', async () => {
    const draft = await mockReadDraft('PARTNERSHIP')
    expect(draft.ok).toBe(true)
    const version = draft.ok ? draft.value.draft.version : 0
    expect(version).toBe(1)

    expect((await mockAdopt('PARTNERSHIP', version)).ok).toBe(true)
    const again = await mockAdopt('PARTNERSHIP', version)
    expect(again.ok).toBe(false)

    const after = await consoleNow()
    const partnership = after.entityTypes.find(
      (t) => t.entityType === 'PARTNERSHIP',
    )
    expect(partnership?.versions[0].status).toBe('ACTIVE')
    expect(partnership?.draftReady).toBe(false)
  })

  it('changing what is asked stops the type and prepares the next version', async () => {
    expect((await mockStopEntityType('SOLE_PROPRIETORSHIP', true)).ok).toBe(
      true,
    )
    const draft = await mockReadDraft('SOLE_PROPRIETORSHIP')
    expect(draft.ok && draft.value.draft.version).toBe(2)
    expect((await mockAdopt('SOLE_PROPRIETORSHIP', 2)).ok).toBe(true)

    const sole = (await consoleNow()).entityTypes.find(
      (t) => t.entityType === 'SOLE_PROPRIETORSHIP',
    )
    expect(sole?.versions.map((v) => [v.version, v.status])).toEqual([
      [2, 'ACTIVE'],
      [1, 'WITHDRAWN'],
    ])
  })

  it('pausing NDI leaves adoptions as they are', async () => {
    expect((await mockPauseNdiAccess()).ok).toBe(true)
    const after = await consoleNow()
    expect(after.ndiAccess).toBe('REMOVED')
    expect(after.entityTypes[0].versions[0].status).toBe('ACTIVE')
  })

  it('holds adoption while an objection is open', async () => {
    const raised = await mockRaiseObjection(null, 'We do not need the name.')
    expect(raised.ok).toBe(true)
    const held = await mockAdopt('PARTNERSHIP', 1)
    expect(
      !held.ok && held.failure.kind === 'http' && held.failure.codes,
    ).toEqual(['ADOPTION_OBJECTION_OPEN'])

    if (raised.ok) {
      await mockWithdrawObjection(raised.value.id)
    }
    expect((await mockAdopt('PARTNERSHIP', 1)).ok).toBe(true)
  })

  it('starts empty in the empty scenario', async () => {
    resetAdoptionMock('empty')
    const data = await consoleNow()
    expect(data.entityTypes.every((t) => t.versions.length === 0)).toBe(true)
    expect((await mockReadDraft('PARTNERSHIP')).ok).toBe(false)
  })
})
