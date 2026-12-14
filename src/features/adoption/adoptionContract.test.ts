import {
  type AuthorityConsole,
  type EntityTypeState,
  authorityRole,
  choiceAvailability,
  classifyAdoptionFailure,
  createLatestRequest,
  earlierVersionsOf,
  liveEntityTypes,
  needsEntityType,
  nextEnabledIndex,
  readableEntityType,
  reloadsAfterAdoptFailure,
  stageOf,
  stopChoiceFromQuery,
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
    expect(classifyAdoptionFailure(http(503))).toBe('OFFLINE')
    expect(classifyAdoptionFailure(http(400))).toBe('UNKNOWN')
  })
})

describe('classifyAdoptionFailure by call', () => {
  const http = (statusCode: number, codes: string[] = []) =>
    ({ kind: 'http', statusCode, codes }) as const

  it('calls a bare 409 E7 only when adopting', () => {
    expect(classifyAdoptionFailure(http(409), 'adopt')).toBe('E7')
    expect(classifyAdoptionFailure(http(409))).toBe('CHANGED')
    expect(classifyAdoptionFailure(http(409), 'other')).toBe('CHANGED')
  })

  it('keeps a known code whatever the call', () => {
    expect(
      classifyAdoptionFailure(http(409, ['ADOPTION_ALREADY_ADOPTED']), 'other'),
    ).toBe('E7')
  })

  it('reads a 401 as a lapsed session, not a missing role', () => {
    expect(classifyAdoptionFailure(http(401))).toBe('SIGNED_OUT')
    expect(classifyAdoptionFailure(http(401), 'adopt')).toBe('SIGNED_OUT')
  })

  it('says something different for each', () => {
    expect(adoptionCopy.problem('CHANGED', 'partnership')).not.toMatch(
      /someone else/i,
    )
    expect(adoptionCopy.problem('SIGNED_OUT', 'partnership')).toMatch(
      /sign in again/i,
    )
  })
})

describe('reloadsAfterAdoptFailure', () => {
  it('reloads only when the draft on screen is out of date', () => {
    expect(reloadsAfterAdoptFailure('E7')).toBe(true)
    expect(reloadsAfterAdoptFailure('OBJECTION_OPEN')).toBe(true)
    for (const other of ['E1', 'E3', 'OFFLINE', 'SIGNED_OUT'] as const) {
      expect(reloadsAfterAdoptFailure(other)).toBe(false)
    }
  })
})

describe('readableEntityType', () => {
  it('never shows the raw name', () => {
    expect(readableEntityType('SOLE_PROPRIETORSHIP')).toBe(
      'sole proprietorship',
    )
    expect(readableEntityType('PARTNERSHIP')).toBe('partnership')
    expect(
      adoptionCopy.problem('E1', readableEntityType('SOLE_PROPRIETORSHIP')),
    ).not.toContain('SOLE_PROPRIETORSHIP')
  })
})

describe('earlierVersionsOf', () => {
  it('leaves out the version in use now', () => {
    const live = type('A', [version(2, 'ACTIVE'), version(1, 'WITHDRAWN')])
    expect(earlierVersionsOf(live).map((v) => v.version)).toEqual([1])
    expect(earlierVersionsOf(type('A', [version(1, 'ACTIVE')]))).toEqual([])
  })

  it('lists every version once the type is stopped', () => {
    const stopped = type('A', [
      version(2, 'WITHDRAWN'),
      version(1, 'WITHDRAWN'),
    ])
    expect(earlierVersionsOf(stopped).map((v) => v.version)).toEqual([2, 1])
  })
})

describe('nextEnabledIndex', () => {
  const all = [true, true, true]

  it('moves and wraps round', () => {
    expect(nextEnabledIndex(0, 1, all)).toBe(1)
    expect(nextEnabledIndex(2, 1, all)).toBe(0)
    expect(nextEnabledIndex(0, -1, all)).toBe(2)
  })

  it('skips options that can’t be chosen', () => {
    expect(nextEnabledIndex(1, 1, [false, true, true])).toBe(2)
    expect(nextEnabledIndex(2, 1, [false, true, true])).toBe(1)
    expect(nextEnabledIndex(1, -1, [true, true, false])).toBe(0)
  })

  it('starts from the right end with nothing selected', () => {
    expect(nextEnabledIndex(-1, 1, all)).toBe(0)
    expect(nextEnabledIndex(-1, -1, all)).toBe(2)
  })

  it('stays put when nothing else can be chosen', () => {
    expect(nextEnabledIndex(1, 1, [false, true, false])).toBe(1)
    expect(nextEnabledIndex(0, 1, [false, false, false])).toBe(0)
  })
})

describe('createLatestRequest', () => {
  it('drops an earlier read that answers last', () => {
    const latest = createLatestRequest()
    const first = latest.begin()
    const second = latest.begin()
    expect(latest.isCurrent(second)).toBe(true)
    expect(latest.isCurrent(first)).toBe(false)
  })

  it('drops whatever is in flight on invalidate (switching organisation)', () => {
    const latest = createLatestRequest()
    const forOrgA = latest.begin()
    latest.invalidate()
    expect(latest.isCurrent(forOrgA)).toBe(false)
    expect(latest.isCurrent(latest.begin())).toBe(true)
  })
})

describe('stopChoiceFromQuery', () => {
  it('preselects pausing NDI from the console link', () => {
    expect(stopChoiceFromQuery('pause')).toBe('PAUSE_NDI')
  })
  it('preselects nothing otherwise', () => {
    expect(stopChoiceFromQuery(undefined)).toBeNull()
    expect(stopChoiceFromQuery('stop')).toBeNull()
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
  it('sends the officer to NDI to undo a pause until A4 is built', () => {
    expect(stopOutcome('PAUSE_NDI', null).undo).toBe(
      'Ask NDI to turn it back on.',
    )
    for (const text of [
      adoptionCopy.console.ndiRemoved,
      adoptionCopy.stop.pauseBody,
      adoptionCopy.stop.ndiAlreadyPaused,
    ]) {
      expect(text).toMatch(/Ask NDI to turn it back on\.$/)
    }
  })

  it('restates the choice in the stop confirmation title', () => {
    expect(
      adoptionCopy.stop.confirmTitle('STOP_ENTITY_TYPE', 'sole proprietorship'),
    ).toBe('Stop sole proprietorships?')
  })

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
