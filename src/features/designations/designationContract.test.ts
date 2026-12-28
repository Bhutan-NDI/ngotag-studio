import {
  MOCK_SELF_ID,
  allChecksPassed,
  daysSince,
  entityTypesOf,
  entityTypesText,
  isProposer,
  scopeText,
  shortDate,
  singularChoice,
  singularOf,
  stageOf,
} from './designationContract'
import { describe, expect, it } from 'vitest'

import { makeDesignation } from './designationMock'

const base = {
  id: 'd1',
  organisation: { id: 'o1', name: 'Sample Authority' },
  scope: [{ entityType: 'Company', credentialType: 'Certificate' }],
}
const person = { id: 'p2', name: 'Someone' }

describe('stageOf', () => {
  it('walks a designation through its stages', () => {
    expect(stageOf(makeDesignation({ ...base, status: 'PENDING' }))).toBe(
      'AWAITING_APPROVAL',
    )
    expect(
      stageOf(
        makeDesignation({ ...base, status: 'PENDING', approvedBy: person }),
      ),
    ).toBe('AWAITING_AUTHORITY')
    expect(
      stageOf(
        makeDesignation({
          ...base,
          status: 'PENDING',
          approvedBy: person,
          acceptedBy: person,
        }),
      ),
    ).toBe('AWAITING_ACTIVATION')
    expect(stageOf(makeDesignation({ ...base, status: 'ACTIVE' }))).toBe(
      'ACTIVE',
    )
    expect(stageOf(makeDesignation({ ...base, status: 'WITHDRAWN' }))).toBe(
      'WITHDRAWN',
    )
  })

  it('waits for the organisation until NDI’s access is granted too (P2)', () => {
    // Kind N has accepted by its invitation when it gets here.
    const accepted = makeDesignation({
      ...base,
      kind: 'N',
      status: 'PENDING',
      approvedBy: person,
      acceptedBy: person,
      ndiAccess: 'REMOVED',
    })
    expect(stageOf(accepted)).toBe('AWAITING_AUTHORITY')
    expect(stageOf({ ...accepted, ndiAccess: 'GRANTED' })).toBe(
      'AWAITING_ACTIVATION',
    )
  })
})

describe('isProposer', () => {
  it('treats the sample proposer as whoever is signed in', () => {
    const mine = makeDesignation({
      ...base,
      status: 'PENDING',
      proposedBy: { id: MOCK_SELF_ID, name: 'You' },
    })
    expect(isProposer(mine, 'anyone')).toBe(true)
  })

  it('matches a real proposer by id, and only by id', () => {
    const theirs = makeDesignation({
      ...base,
      status: 'PENDING',
      proposedBy: person,
    })
    expect(isProposer(theirs, 'p2')).toBe(true)
    expect(isProposer(theirs, 'p3')).toBe(false)
    expect(isProposer(theirs, null)).toBe(false)
  })
})

describe('daysSince', () => {
  const now = new Date('2026-12-10T12:00:00.000Z').getTime()

  it('counts whole days', () => {
    expect(daysSince('2026-12-03T12:00:00.000Z', now)).toBe(7)
    expect(daysSince('2026-12-10T08:00:00.000Z', now)).toBe(0)
  })

  it('never goes below zero, and tolerates missing or bad dates', () => {
    expect(daysSince('2027-01-01T00:00:00.000Z', now)).toBe(0)
    expect(daysSince(null, now)).toBeNull()
    expect(daysSince('not a date', now)).toBeNull()
  })
})

describe('shortDate', () => {
  it('shows a dash when there is no usable date', () => {
    expect(shortDate(null)).toBe('—')
    expect(shortDate('nope')).toBe('—')
  })
})

describe('entityTypesOf', () => {
  it('lists each entity type once', () => {
    expect(
      entityTypesOf([
        { entityType: 'Company', credentialType: 'A' },
        { entityType: 'Company', credentialType: 'B' },
        { entityType: 'Partnership', credentialType: 'A' },
      ]),
    ).toEqual(['Company', 'Partnership'])
  })
})

describe('allChecksPassed', () => {
  it('needs checks to exist and every one to pass', () => {
    expect(allChecksPassed(null)).toBe(false)
    expect(allChecksPassed([])).toBe(false)
    expect(
      allChecksPassed([
        { id: 'P2', result: 'PASS' },
        { id: 'P3', result: 'FAIL', failure: 'E1' },
      ]),
    ).toBe(false)
    expect(
      allChecksPassed([
        { id: 'P2', result: 'PASS' },
        { id: 'P3', result: 'PASS' },
      ]),
    ).toBe(true)
  })
})

describe('wording helpers', () => {
  const scope = [
    { entityType: 'Sole proprietorships', credentialType: 'Trade Licence' },
    { entityType: 'Partnerships', credentialType: 'Trade Licence' },
  ]

  it('makes a plural entity type singular', () => {
    expect(singularOf('Sole proprietorships')).toBe('sole proprietorship')
    expect(singularOf('Companies')).toBe('company')
    expect(singularOf('Farm businesses')).toBe('farm business')
  })

  it('writes the platform’s identifiers in words', () => {
    const coded = [
      {
        entityType: 'PRIVATE_LIMITED_COMPANY',
        credentialType: 'CompanyRegistration',
      },
    ]
    expect(scopeText(coded)).toBe(
      'Private limited companies — Company registration',
    )
    expect(entityTypesText(coded)).toBe('private limited companies')
    expect(singularChoice(coded)).toBe('a private limited company')
  })

  it('writes the scope as the prototype does', () => {
    expect(entityTypesText(scope)).toBe('sole proprietorships and partnerships')
    expect(singularChoice(scope)).toBe('a sole proprietorship or a partnership')
    expect(scopeText(scope)).toBe(
      'Sole proprietorships — Trade Licence; Partnerships — Trade Licence',
    )
  })

  it('reads one entity type without a joiner', () => {
    expect(entityTypesText(scope.slice(0, 1))).toBe('sole proprietorships')
  })
})
