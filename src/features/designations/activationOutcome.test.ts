import {
  type ActivationAnswer,
  type PlatformCheck,
  applyActivation,
} from './activationOutcome'
import type { Designation, DesignationResult } from './designationContract'
import { describe, expect, it } from 'vitest'
import { detailsText, failureLink, failureText } from './ActivationParts'
import { makeDesignation } from './designationMock'

const AT = '2026-12-28T09:00:00.000Z'
const accepted = makeDesignation({
  id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
  organisation: { id: 'o', name: 'Sample Authority' },
  scope: [{ entityType: 'Companies', credentialType: 'Registration' }],
  status: 'PENDING',
})

const passed = (check: PlatformCheck['check']): PlatformCheck => ({
  check,
  status: 'PASSED',
  message: 'ok',
})

const run = (
  answer: ActivationAnswer,
  designation: Designation = accepted,
): DesignationResult<Designation> => applyActivation(designation, answer, AT)

const after = (answer: ActivationAnswer): Designation => {
  const result = run(answer)
  if (!result.ok) {
    throw new Error(result.problem)
  }
  return result.value
}

const refusedBy = (row: Omit<PlatformCheck, 'status'>): Designation =>
  after({
    outcome: 'REFUSED',
    step: 'CHECKS',
    reason: row.message,
    report: { results: [passed('P1'), { ...row, status: 'FAILED' }] },
  })

const firstText = (designation: Designation): string =>
  failureText(designation.activation![0], designation)

describe('switched on', () => {
  it('is active, with every check passed', () => {
    const next = after({
      outcome: 'ACTIVATED',
      designation: { activatedAt: '2026-12-28T08:59:00.000Z' },
    })
    expect(next.status).toBe('ACTIVE')
    expect(next.activatedAt).toBe('2026-12-28T08:59:00.000Z')
    expect(next.activation?.every((c) => c.result === 'PASS')).toBe(true)
    expect(next.heldBack).toBeNull()
  })

  it('counts P8 only for an existing organisation', () => {
    const ids = (kind: Designation['kind']): string[] => {
      const result = run(
        { outcome: 'ALREADY_ACTIVE', designation: { activatedAt: null } },
        { ...accepted, kind },
      )
      return result.ok ? result.value.activation!.map((c) => c.id) : []
    }
    expect(ids('E')).toContain('P8')
    expect(ids('N')).not.toContain('P8')
  })
})

describe('a failed check', () => {
  it('leaves out the approval when it passed, and keeps the rest in order', () => {
    const next = after({
      outcome: 'REFUSED',
      step: 'CHECKS',
      reason: 'x',
      report: {
        results: [
          passed('P1'),
          passed('P2'),
          { check: 'P3', status: 'FAILED', code: 'E2', message: 'x' },
          { check: 'P4', status: 'NOT_CHECKED', message: 'No agent yet.' },
        ],
      },
    })
    expect(next.status).toBe('PENDING')
    expect(next.checkedAt).toBe(AT)
    expect(next.activation).toEqual([
      { id: 'P2', result: 'PASS' },
      { id: 'P3', result: 'FAIL', failure: 'E2' },
      { id: 'P4', result: 'NOT_RUN', message: 'No agent yet.' },
    ])
  })

  it('names the wrong method, no identity, or an unknown network (E3)', () => {
    const e3 = (observed: object): string =>
      firstText(
        refusedBy({
          check: 'P4',
          code: 'E3',
          message: 'x',
          observed: { ...observed },
        }),
      )
    expect(e3({ method: 'key' })).toContain('is did:key.')
    expect(e3({ method: null })).toContain('is not set.')
    expect(e3({ method: 'ethr', namespace: 'sepolia' })).toContain('(sepolia)')
  })

  it('lists what is missing, or says it could not be read (E4)', () => {
    const missing = refusedBy({
      check: 'P5',
      code: 'E4',
      message: 'x',
      observed: { missing: ['issuance', 'verification'] },
    })
    expect(firstText(missing)).toContain('issuance, verification')
    const unread = refusedBy({
      check: 'P5',
      code: 'E4',
      message: 'They could not be read.',
      observed: { unreadable: true },
    })
    expect(firstText(unread)).toBe('They could not be read.')
    expect(unread.activation?.[0].resolvedBy).toBe('NDI')
  })

  it('names the incumbent and the entity type in words (E5)', () => {
    const next = refusedBy({
      check: 'P6',
      code: 'E5',
      message: 'x',
      observed: {
        incumbent: {
          designationId: 'other-id',
          organisationName: null,
          entityType: 'PRIVATE_LIMITED_COMPANY',
        },
      },
    })
    expect(firstText(next)).toContain(
      'Another authority is already the foundational issuer for private limited companies.',
    )
    expect(failureLink(next.activation![0], next)).toEqual({
      label: 'View the incumbent',
      href: '/platform/designations/other-id',
    })
  })

  it('has no link to an incumbent the platform doesn’t identify (E5)', () => {
    const next = refusedBy({
      check: 'P6',
      code: 'E5',
      message: 'x',
      observed: { incumbent: { entityType: 'PRIVATE_LIMITED_COMPANY' } },
    })
    expect(failureLink(next.activation![0], next)).toBeNull()
  })

  it('links to who has yet to accept (E1), and from no other failure', () => {
    const waiting = refusedBy({ check: 'P2', code: 'E1', message: 'x' })
    expect(failureLink(waiting.activation![0], waiting)).toEqual({
      label: 'View the acceptance status',
      href: `/platform/designations/${accepted.id}`,
    })
    const setUp = refusedBy({ check: 'P3', code: 'E2', message: 'x' })
    expect(failureLink(setUp.activation![0], setUp)).toBeNull()
  })

  it.each([
    ['NOT_GRANTED', 'ORGANISATION'],
    ['NOT_CONFIGURED', 'NDI'],
  ])('says who resolves NDI’s access when it is %s', (principal, who) => {
    const next = refusedBy({
      check: 'P2',
      code: 'E1',
      message: 'The access is missing.',
      observed: { principal },
    })
    expect(next.activation?.[0].resolvedBy).toBe(who)
    expect(firstText(next)).toBe('The access is missing.')
  })

  it.each([
    [2, 'OFFICIAL'],
    [0, 'NDI'],
    [undefined, 'NDI'],
  ])('with %s other accounts above member, is resolved by %s', (count, who) => {
    const next = refusedBy({
      check: 'P8',
      code: 'E16',
      message: 'Other accounts …',
      observed: { othersCount: count },
    })
    expect(next.activation?.[0].resolvedBy).toBe(who)
  })
})

describe('stopped after the checks', () => {
  it.each<[ActivationAnswer, string]>([
    [{ outcome: 'RETRY', step: 'LISTING', reason: 'r' }, 'E17'],
    [{ outcome: 'RETRY', step: 'PRINCIPAL', reason: 'r' }, 'NDI_ACCESS'],
    [{ outcome: 'REFUSED', step: 'PRINCIPAL', reason: 'r' }, 'NDI_ACCESS'],
    [{ outcome: 'REFUSED', step: 'LISTING', code: 'E18', reason: 'r' }, 'E18'],
    [{ outcome: 'REFUSED', step: 'LISTING', code: 'E21', reason: 'r' }, 'E21'],
    [{ outcome: 'REFUSED', step: 'LISTING', reason: 'r' }, 'E19'],
    [{ outcome: 'REFUSED', step: 'DID', reason: 'r' }, 'TAKEN_OFF'],
    [{ outcome: 'REFUSED', step: 'ACTIVATION', reason: 'r' }, 'TAKEN_OFF'],
    [{ outcome: 'UNDO_PENDING', step: 'DID', reason: 'r' }, 'STILL_LISTED'],
  ])('%j is %s', (answer, problem) => {
    const next = after(answer)
    expect(next.heldBack).toEqual({ problem, reason: 'r' })
    expect(next.status).toBe('PENDING')
    expect(next.activation?.every((c) => c.result === 'PASS')).toBe(true)
  })

  it('changes nothing while another submission is running', () => {
    expect(run({ outcome: 'RETRY', step: 'ACTIVATION', reason: 'r' })).toEqual({
      ok: false,
      problem: 'ALREADY_RUNNING',
    })
  })

  it('gives no result when a check could not be read', () => {
    expect(run({ outcome: 'RETRY', step: 'CHECKS', reason: 'r' })).toEqual({
      ok: false,
      problem: 'CHECKS_UNREAD',
    })
  })

  it('gives the platform’s reason once in the copied details', () => {
    const details = (answer: ActivationAnswer): string =>
      detailsText(after(answer))
    const refused = details({
      outcome: 'REFUSED',
      step: 'LISTING',
      code: 'E19',
      reason: 'the DID is unknown',
    })
    expect(refused.split('the DID is unknown')).toHaveLength(2)
    expect(
      details({ outcome: 'RETRY', step: 'LISTING', reason: 'timed out' }),
    ).toContain('The platform said: timed out')
  })
})
