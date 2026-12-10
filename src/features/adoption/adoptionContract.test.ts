import {
  type AuthorityConsole,
  type EntityTypeState,
  authorityRole,
  choiceAvailability,
  classifyAdoptionFailure,
  liveEntityTypes,
  needsEntityType,
  stageOf,
} from './adoptionContract'
import {
  NOTHING_UNVERIFIED,
  adoptionCopy,
  stopConfirmation,
  stopDone,
  stopOutcome,
} from '@/config/copy/adoption'
import { describe, expect, it } from 'vitest'

const version = (
  n: number,
  status: 'ACTIVE' | 'WITHDRAWN',
): EntityTypeState['versions'][number] => ({
  version: n,
  status,
  adoptedByName: 'Officer',
  adoptedAt: '2026-11-18T04:30:00.000Z',
  withdrawnByName: status === 'WITHDRAWN' ? 'Officer' : null,
  withdrawnAt: status === 'WITHDRAWN' ? '2026-11-20T04:30:00.000Z' : null,
})

const type = (
  entityType: string,
  versions: EntityTypeState['versions'],
): EntityTypeState => ({
  entityType,
  entityTypeLabel: entityType.toLowerCase(),
  versions,
  draftReady: false,
  objection: null,
})

const consoleWith = (
  entityTypes: EntityTypeState[],
  ndiAccess: AuthorityConsole['ndiAccess'] = 'PRESENT',
): AuthorityConsole => ({
  organisationName: 'Authority',
  ndiAccess,
  entityTypes,
})

describe('stageOf', () => {
  it('reads the newest version', () => {
    expect(stageOf(type('A', [])).kind).toBe('not-adopted')
    expect(stageOf(type('A', [version(1, 'ACTIVE')])).kind).toBe('live')
    expect(
      stageOf(type('A', [version(2, 'WITHDRAWN'), version(1, 'WITHDRAWN')]))
        .kind,
    ).toBe('stopped')
  })
})

describe('choiceAvailability', () => {
  const live = consoleWith([type('A', [version(1, 'ACTIVE')]), type('B', [])])

  it('offers every option while something is live and NDI has access', () => {
    expect(liveEntityTypes(live).map((t) => t.entityType)).toEqual(['A'])
    expect(choiceAvailability('PAUSE_NDI', live)).toBe('available')
    expect(choiceAvailability('STOP_ENTITY_TYPE', live)).toBe('available')
    expect(choiceAvailability('CHANGE_REQUEST', live)).toBe('available')
  })

  it('says why an option is out', () => {
    const none = consoleWith([type('B', [])], 'REMOVED')
    expect(choiceAvailability('PAUSE_NDI', none)).toBe('ndi-already-paused')
    expect(choiceAvailability('STOP_ENTITY_TYPE', none)).toBe('none-live')
    expect(choiceAvailability('CHANGE_REQUEST', none)).toBe('none-live')
  })

  it('asks for an entity type only for B and C', () => {
    expect(needsEntityType('PAUSE_NDI')).toBe(false)
    expect(needsEntityType('STOP_ENTITY_TYPE')).toBe(true)
    expect(needsEntityType('CHANGE_REQUEST')).toBe(true)
  })
})

describe('classifyAdoptionFailure', () => {
  const http = (statusCode: number, codes: string[] = []) =>
    ({ kind: 'http', statusCode, codes }) as const

  it('prefers a known code over the status', () => {
    expect(classifyAdoptionFailure(http(400, ['ADOPTION_OUT_OF_SCOPE']))).toBe(
      'E1',
    )
    expect(
      classifyAdoptionFailure(
        http(400, ['ADOPTION_SCHEMA_OTHER_ORGANISATION']),
      ),
    ).toBe('E3')
    expect(
      classifyAdoptionFailure(http(409, ['ADOPTION_OBJECTION_OPEN'])),
    ).toBe('OBJECTION_OPEN')
  })

  it('falls back to the status', () => {
    expect(classifyAdoptionFailure({ kind: 'network' })).toBe('OFFLINE')
    expect(classifyAdoptionFailure(http(403))).toBe('NO_PERMISSION')
    expect(classifyAdoptionFailure(http(404))).toBe('NOT_FOUND')
    expect(classifyAdoptionFailure(http(409))).toBe('E7')
    expect(classifyAdoptionFailure(http(503))).toBe('OFFLINE')
    expect(classifyAdoptionFailure(http(400))).toBe('UNKNOWN')
  })
})

describe('authorityRole', () => {
  it('never treats an NDI admin as the authority owner', () => {
    expect(authorityRole(['owner', 'ALLOW_VERIFIER'], true)).toBe('ndi-admin')
  })

  it('reads the organisation role', () => {
    expect(authorityRole(['owner'], false)).toBe('owner')
    expect(authorityRole(['member'], false)).toBe('member')
    expect(authorityRole(null, false)).toBe('unknown')
  })
})

describe('adoption copy', () => {
  const words = /\b(revoke|endorse|schema|proof request|DID)\b/i

  it('restates what carries on in every stop confirmation', () => {
    for (const choice of [
      'PAUSE_NDI',
      'STOP_ENTITY_TYPE',
      'CHANGE_REQUEST',
    ] as const) {
      expect(stopConfirmation(choice, 'partnership')).toContain(
        stopOutcome(choice, 'partnership').continues,
      )
    }
  })

  it('keeps the standing statement word for word (UXD-20)', () => {
    expect(NOTHING_UNVERIFIED).toBe(
      'None of these un-verifies a business. A business you’ve already confirmed stays confirmed.',
    )
  })

  it('keeps banned words out of the stop and console copy', () => {
    const texts = [
      ...Object.values(adoptionCopy.stop).filter(
        (v): v is string => typeof v === 'string',
      ),
      ...Object.values(adoptionCopy.console).filter(
        (v): v is string => typeof v === 'string',
      ),
      ...(['PAUSE_NDI', 'STOP_ENTITY_TYPE', 'CHANGE_REQUEST'] as const).flatMap(
        (c) => [
          stopConfirmation(c, 'partnership'),
          stopDone(c, 'partnership'),
          ...Object.values(stopOutcome(c, 'partnership')),
        ],
      ),
    ]
    texts.forEach((text) => expect(text).not.toMatch(words))
  })
})
