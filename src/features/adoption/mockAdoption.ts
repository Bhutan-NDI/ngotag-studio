import {
  ADOPTION_ERROR_CODES,
  type AdoptionDraft,
  type AdoptionVersion,
  type AuthorityConsole,
  type Objection,
} from './adoptionContract'

import type { ApiFailure } from '@/features/signup/signupContract'
import type { ApiResult } from '@/features/signup/signupApi'

/**
 * MOCK DATA for the adoption screens (UX-EW-02 SCR-ADO-01 to SCR-ADO-04),
 * until the platform serves the adoption records (task "Part 2 — Build the
 * adoption records"). Nothing here calls the platform or holds real data.
 *
 * Off unless NEXT_PUBLIC_ADOPTION_MOCK is 'true', so an environment that
 * leaves it out calls the platform. Remove this file, and the checks for it,
 * once the endpoints exist.
 *
 * The data is an authority covering two entity types: sole proprietorships,
 * live at version 1, and partnerships, with a draft ready to review. State
 * lives in memory, so it survives moving between the screens and resets on a
 * full reload. Add `?mock=<scenario>` to a page URL to see other states:
 *   empty             nothing adopted, no draft ready
 *   out-of-scope      adopting answers E1
 *   other-org         adopting answers E3
 *   conflict          adopting answers E7
 *   offline           every write fails to reach the platform
 */
export const isAdoptionMocked = process.env.NEXT_PUBLIC_ADOPTION_MOCK === 'true'

export type AdoptionMockScenario =
  | 'default'
  | 'empty'
  | 'out-of-scope'
  | 'other-org'
  | 'conflict'
  | 'offline'

const SCENARIOS = new Set<string>([
  'default',
  'empty',
  'out-of-scope',
  'other-org',
  'conflict',
  'offline',
])

let state: MockState | null = null
let stateScenario: AdoptionMockScenario | null = null

/**
 * The scenario named in the URL, or the one already in use: links between
 * the screens drop `?mock=`, and moving between them keeps the scenario.
 */
export function currentAdoptionScenario(): AdoptionMockScenario {
  if (typeof window !== 'undefined') {
    const value = new URLSearchParams(window.location.search).get('mock')
    if (value && SCENARIOS.has(value)) {
      return value as AdoptionMockScenario
    }
  }
  return stateScenario ?? 'default'
}

const OFFICER = 'Karma Wangmo'
const NOW = (): string => new Date().toISOString()

const SOLE = 'SOLE_PROPRIETORSHIP'
const PARTNERSHIP = 'PARTNERSHIP'

const LABELS: Record<string, string> = {
  [SOLE]: 'sole proprietorship',
  [PARTNERSHIP]: 'partnership',
}

interface MockState {
  ndiAccess: 'PRESENT' | 'REMOVED'
  versions: Record<string, AdoptionVersion[]>
  drafts: Record<string, boolean>
  objections: Objection[]
}

function initialState(scenario: AdoptionMockScenario): MockState {
  return scenario === 'empty'
    ? {
        ndiAccess: 'PRESENT',
        versions: { [SOLE]: [], [PARTNERSHIP]: [] },
        drafts: { [SOLE]: false, [PARTNERSHIP]: false },
        objections: [],
      }
    : {
        ndiAccess: 'PRESENT',
        versions: {
          [SOLE]: [
            {
              version: 1,
              status: 'ACTIVE',
              adoptedByName: OFFICER,
              adoptedAt: '2026-11-18T04:30:00.000Z',
              withdrawnByName: null,
              withdrawnAt: null,
            },
          ],
          [PARTNERSHIP]: [],
        },
        drafts: { [SOLE]: false, [PARTNERSHIP]: true },
        objections: [],
      }
}

/** The mock's state, reset when the scenario in the URL changes. */
function store(): MockState {
  const scenario = currentAdoptionScenario()
  if (!state || stateScenario !== scenario) {
    state = initialState(scenario)
    stateScenario = scenario
  }
  return state
}

/** For tests: start again from a scenario's data. */
export function resetAdoptionMock(
  scenario: AdoptionMockScenario = 'default',
): void {
  state = initialState(scenario)
  stateScenario = scenario
}

const delay = (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, process.env.NODE_ENV === 'test' ? 0 : 400)
  })

const fail = (statusCode: number, code: string): ApiFailure => ({
  kind: 'http',
  statusCode,
  codes: [code],
})

const objectionFor = (s: MockState, entityType: string): Objection | null =>
  s.objections.find(
    (o) => o.entityType === entityType || o.entityType === null,
  ) ?? null

const nextVersion = (s: MockState, entityType: string): number =>
  (s.versions[entityType]?.[0]?.version ?? 0) + 1

export async function mockReadConsole(): Promise<ApiResult<AuthorityConsole>> {
  await delay()
  const s = store()
  return {
    ok: true,
    value: {
      organisationName: 'Ministry of Industry, Commerce and Employment',
      ndiAccess: s.ndiAccess,
      entityTypes: [SOLE, PARTNERSHIP].map((entityType) => ({
        entityType,
        entityTypeLabel: LABELS[entityType],
        versions: [...(s.versions[entityType] ?? [])],
        draftReady: Boolean(s.drafts[entityType]),
        objection: objectionFor(s, entityType),
      })),
    },
  }
}

export async function mockReadDraft(
  entityType: string,
): Promise<ApiResult<{ draft: AdoptionDraft; objection: Objection | null }>> {
  await delay()
  const s = store()
  if (!LABELS[entityType] || !s.drafts[entityType]) {
    return { ok: false, failure: fail(404, 'NOT_FOUND') }
  }
  const proprietor = entityType === SOLE
  return {
    ok: true,
    value: {
      draft: {
        entityType,
        entityTypeLabel: LABELS[entityType],
        version: nextVersion(s, entityType),
        items: [
          {
            label: 'Citizenship ID number',
            why: proprietor
              ? 'To find the licences held by this person.'
              : 'To find the partnerships this person is a partner in.',
          },
          {
            label: 'Full name',
            why: 'To match the name on the licence register.',
          },
        ],
        purpose: proprietor
          ? 'To confirm you hold a trade licence as a sole proprietor.'
          : 'To confirm you are a partner in a registered partnership.',
        credentialContains: proprietor
          ? [
              'Business name',
              'Trade licence number',
              'Licence holder',
              'Valid until',
            ]
          : [
              'Partnership name',
              'Registration number',
              'Partners',
              'Registered on',
            ],
        agreementReference: proprietor ? 'MoICE-AA-001' : 'MoICE-AA-002',
        draftedBy: 'NDI',
        schema: {
          url: `https://schema.ngotag.com/schemas/moice-${entityType.toLowerCase()}`,
          publishedByName: OFFICER,
          publishedAt: '2026-11-12T03:00:00.000Z',
        },
      },
      objection: objectionFor(s, entityType),
    },
  }
}

export async function mockAdopt(
  entityType: string,
  version: number,
): Promise<ApiResult<AdoptionVersion>> {
  await delay()
  const s = store()
  const scenario = currentAdoptionScenario()
  if (scenario === 'offline') {
    return { ok: false, failure: { kind: 'network' } }
  }
  if (scenario === 'out-of-scope') {
    return { ok: false, failure: fail(400, ADOPTION_ERROR_CODES.outOfScope) }
  }
  if (scenario === 'other-org') {
    return {
      ok: false,
      failure: fail(400, ADOPTION_ERROR_CODES.schemaOtherOrganisation),
    }
  }
  if (objectionFor(s, entityType)) {
    return { ok: false, failure: fail(409, ADOPTION_ERROR_CODES.objectionOpen) }
  }
  const versions = s.versions[entityType] ?? []
  if (
    scenario === 'conflict' ||
    versions[0]?.status === 'ACTIVE' ||
    version !== nextVersion(s, entityType)
  ) {
    return {
      ok: false,
      failure: fail(409, ADOPTION_ERROR_CODES.alreadyAdopted),
    }
  }
  const adopted: AdoptionVersion = {
    version,
    status: 'ACTIVE',
    adoptedByName: OFFICER,
    adoptedAt: NOW(),
    withdrawnByName: null,
    withdrawnAt: null,
  }
  s.versions[entityType] = [adopted, ...versions]
  s.drafts[entityType] = false
  return { ok: true, value: adopted }
}

export async function mockStopEntityType(
  entityType: string,
  draftNext: boolean,
): Promise<ApiResult<AdoptionVersion>> {
  await delay()
  const s = store()
  if (currentAdoptionScenario() === 'offline') {
    return { ok: false, failure: { kind: 'network' } }
  }
  const [current, ...rest] = s.versions[entityType] ?? []
  if (!current || current.status !== 'ACTIVE') {
    return { ok: false, failure: fail(404, 'NOT_FOUND') }
  }
  const stopped: AdoptionVersion = {
    ...current,
    status: 'WITHDRAWN',
    withdrawnByName: OFFICER,
    withdrawnAt: NOW(),
  }
  s.versions[entityType] = [stopped, ...rest]
  // Option C: NDI prepares the next version for the officer to review.
  s.drafts[entityType] = draftNext
  return { ok: true, value: stopped }
}

export async function mockPauseNdiAccess(): Promise<ApiResult<null>> {
  await delay()
  const s = store()
  if (currentAdoptionScenario() === 'offline') {
    return { ok: false, failure: { kind: 'network' } }
  }
  s.ndiAccess = 'REMOVED'
  return { ok: true, value: null }
}

export async function mockRaiseObjection(
  entityType: string | null,
  note: string,
): Promise<ApiResult<Objection>> {
  await delay()
  const s = store()
  if (currentAdoptionScenario() === 'offline') {
    return { ok: false, failure: { kind: 'network' } }
  }
  const objection: Objection = {
    id: `objection-${s.objections.length + 1}`,
    entityType,
    note,
    raisedByName: OFFICER,
    raisedAt: NOW(),
  }
  s.objections = [...s.objections, objection]
  return { ok: true, value: objection }
}

export async function mockWithdrawObjection(
  id: string,
): Promise<ApiResult<null>> {
  await delay()
  const s = store()
  if (currentAdoptionScenario() === 'offline') {
    return { ok: false, failure: { kind: 'network' } }
  }
  s.objections = s.objections.filter((o) => o.id !== id)
  return { ok: true, value: null }
}
