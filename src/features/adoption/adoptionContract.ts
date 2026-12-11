import type { ApiFailure } from '@/features/signup/signupContract'

/**
 * The records the adoption screens (UX-EW-02 SCR-ADO-01 to SCR-ADO-04) read
 * and write, FLOW-ORG-03 v0.5 and EW-FLOW5-SD v0.3 §4.
 *
 * PROPOSED: the platform has no adoption, authorisation or objection records
 * yet (FLOW-ORG-03 §7.2; task "Part 2 — Build the adoption records"). These
 * shapes and the error codes below are what the screens need; the platform
 * build should serve them or this file changes with it.
 */

export type AdoptionStatus = 'ACTIVE' | 'WITHDRAWN'

/** One thing a citizen is asked to show, and why (FLOW-ORG-03 P5). */
export interface RequestedItem {
  label: string
  /** What the register query uses it for, from the artefact agreement. */
  why: string
}

/** The officer's objection to a draft (FLOW-ORG-03 A5). */
export interface Objection {
  id: string
  /** null: a general objection, covering every entity type in the draft. */
  entityType: string | null
  note: string
  raisedByName: string
  raisedAt: string
}

/**
 * SCR-ADO-01 and SCR-ADO-02: what adopting this entity type would agree to.
 * NDI drafts every first-release request (EW-FLOW5-SD/D22).
 */
export interface AdoptionDraft {
  entityType: string
  entityTypeLabel: string
  /** The version adopting writes: 1, or one above the last withdrawn. */
  version: number
  items: RequestedItem[]
  /** The purpose sentence the citizen sees in their wallet. */
  purpose: string
  /** What the credential contains, as attribute labels. */
  credentialContains: string[]
  agreementReference: string
  draftedBy: 'NDI' | 'AUTHORITY'
  /** The published schema, or null while it isn't published (E2). */
  schema: {
    url: string
    publishedByName: string
    publishedAt: string
  } | null
}

/** One version of an entity type's adoption set, as SCR-ADO-03 lists it. */
export interface AdoptionVersion {
  version: number
  status: AdoptionStatus
  adoptedByName: string
  adoptedAt: string
  withdrawnByName: string | null
  withdrawnAt: string | null
}

/** An entity type in the designation's scope, and what is adopted for it. */
export interface EntityTypeState {
  entityType: string
  entityTypeLabel: string
  /** Newest first. Empty until the first adoption. */
  versions: AdoptionVersion[]
  /** A draft NDI has prepared and checked, ready to review. */
  draftReady: boolean
  /** An open objection covering this entity type, general ones included. */
  objection: Objection | null
}

/** SCR-ADO-03 (and the SCR-DSG-05 region it shares a page with). */
export interface AuthorityConsole {
  organisationName: string
  /** NDI's service account: a member of the organisation, or removed (A3). */
  ndiAccess: 'PRESENT' | 'REMOVED'
  entityTypes: EntityTypeState[]
}

/** What an entity type is now, for the console row. */
export type EntityTypeStage =
  | { kind: 'live'; current: AdoptionVersion }
  | { kind: 'stopped'; last: AdoptionVersion }
  | { kind: 'not-adopted' }

export function stageOf(state: EntityTypeState): EntityTypeStage {
  const [latest] = state.versions
  if (!latest) {
    return { kind: 'not-adopted' }
  }
  return latest.status === 'ACTIVE'
    ? { kind: 'live', current: latest }
    : { kind: 'stopped', last: latest }
}

export const liveEntityTypes = (console: AuthorityConsole): EntityTypeState[] =>
  console.entityTypes.filter((t) => stageOf(t).kind === 'live')

/** SCR-ADO-04: the three options, FLOW-ORG-03 A3, A2 and A1. */
export type StopChoice = 'PAUSE_NDI' | 'STOP_ENTITY_TYPE' | 'CHANGE_REQUEST'

/** SCR-ADO-04 — `?option=pause` arrives from the console's "Remove NDI's access". */
export function stopChoiceFromQuery(
  option: string | undefined,
): StopChoice | null {
  return option === 'pause' ? 'PAUSE_NDI' : null
}

/** Whether an option applies, and why not when it doesn't. */
export type ChoiceAvailability =
  | 'available'
  | 'ndi-already-paused'
  | 'none-live'

export function choiceAvailability(
  choice: StopChoice,
  console: AuthorityConsole,
): ChoiceAvailability {
  if (choice === 'PAUSE_NDI') {
    return console.ndiAccess === 'REMOVED' ? 'ndi-already-paused' : 'available'
  }
  return liveEntityTypes(console).length > 0 ? 'available' : 'none-live'
}

/** Options B and C act on one entity type; A acts on the whole organisation. */
export const needsEntityType = (choice: StopChoice): boolean =>
  choice !== 'PAUSE_NDI'

/*
 * PROPOSED error codes, in the body's `error` field as the platform's
 * exception filter puts them (FLOW-ORG-03 §6).
 */
export const ADOPTION_ERROR_CODES = {
  outOfScope: 'ADOPTION_OUT_OF_SCOPE', // E1
  schemaNotPublished: 'ADOPTION_SCHEMA_NOT_PUBLISHED', // E2
  schemaOtherOrganisation: 'ADOPTION_SCHEMA_OTHER_ORGANISATION', // E3
  requestInvalid: 'ADOPTION_REQUEST_INVALID', // E4
  alreadyAdopted: 'ADOPTION_ALREADY_ADOPTED', // E7
  objectionOpen: 'ADOPTION_OBJECTION_OPEN', // A5
} as const

export type AdoptionProblem =
  | 'E1'
  | 'E2'
  | 'E3'
  | 'E4'
  | 'E7'
  | 'OBJECTION_OPEN'
  /** A 409 on anything but adopting: the record moved on underneath us. */
  | 'CHANGED'
  /** A 401: the session ended, not a missing role. */
  | 'SIGNED_OUT'
  | 'NO_PERMISSION'
  | 'NOT_FOUND'
  | 'OFFLINE'
  | 'UNKNOWN'

const BY_CODE: Record<string, AdoptionProblem> = {
  [ADOPTION_ERROR_CODES.outOfScope]: 'E1',
  [ADOPTION_ERROR_CODES.schemaNotPublished]: 'E2',
  [ADOPTION_ERROR_CODES.schemaOtherOrganisation]: 'E3',
  [ADOPTION_ERROR_CODES.requestInvalid]: 'E4',
  [ADOPTION_ERROR_CODES.alreadyAdopted]: 'E7',
  [ADOPTION_ERROR_CODES.objectionOpen]: 'OBJECTION_OPEN',
}

/** Which call failed: only adopting can collide with another adoption (E7). */
export type AdoptionCall = 'adopt' | 'other'

/**
 * What a failed call means for the screen. A known code wins over the
 * status. A bare 409 is E7 only when adopting; elsewhere (stop, objections)
 * it means the record changed, not that someone else adopted.
 */
export function classifyAdoptionFailure(
  failure: ApiFailure,
  call: AdoptionCall = 'other',
): AdoptionProblem {
  if (failure.kind === 'network') {
    return 'OFFLINE'
  }
  const known = failure.codes.map((code) => BY_CODE[code]).find(Boolean)
  if (known) {
    return known
  }
  if (failure.statusCode === 401) {
    return 'SIGNED_OUT'
  }
  if (failure.statusCode === 403) {
    return 'NO_PERMISSION'
  }
  if (failure.statusCode === 404) {
    return 'NOT_FOUND'
  }
  if (failure.statusCode === 409) {
    return call === 'adopt' ? 'E7' : 'CHANGED'
  }
  if (failure.statusCode >= 500 || failure.statusCode === 429) {
    return 'OFFLINE'
  }
  return 'UNKNOWN'
}

/**
 * Who may act. Only the authority's own OWNER adopts, objects or stops
 * (FLOW-ORG-03 P2, S2). A Platform Admin has no route to SCR-ADO-02 even
 * where Studio lends them owner rights elsewhere (EW-FLOW5-SD/D7).
 */
export type AuthorityRole = 'owner' | 'member' | 'ndi-admin' | 'unknown'

export function authorityRole(
  roles: string[] | null,
  isPlatformAdmin: boolean | null,
): AuthorityRole {
  if (isPlatformAdmin) {
    return 'ndi-admin'
  }
  if (!roles) {
    return 'unknown'
  }
  return roles.includes('owner') ? 'owner' : 'member'
}

/**
 * An entity type as people read it, for when the platform's label isn't
 * loaded yet: SOLE_PROPRIETORSHIP → "sole proprietorship".
 */
export const readableEntityType = (entityType: string): string =>
  entityType.replace(/[_-]+/g, ' ').trim().toLowerCase()

/**
 * After these adopt failures the draft on screen is out of date (someone
 * adopted it, or an objection now holds it), so it is read again.
 */
export const reloadsAfterAdoptFailure = (problem: AdoptionProblem): boolean =>
  problem === 'E7' || problem === 'OBJECTION_OPEN'

/** The versions before the one in use now; all of them once a type is stopped. */
export function earlierVersionsOf(type: EntityTypeState): AdoptionVersion[] {
  return stageOf(type).kind === 'live' ? type.versions.slice(1) : type.versions
}

/**
 * Arrow-key movement in a radio group: the next enabled option in that
 * direction, wrapping round, or `current` if no other is enabled. From no
 * selection (-1), ArrowDown/Right starts at the first, ArrowUp/Left at the last.
 */
export function nextEnabledIndex(
  current: number,
  direction: 1 | -1,
  enabled: readonly boolean[],
): number {
  const count = enabled.length
  let index = current < 0 ? (direction === 1 ? -1 : count) : current
  for (let step = 0; step < count; step += 1) {
    index = (index + direction + count) % count
    if (enabled[index]) {
      return index
    }
  }
  return current
}

/**
 * Keeps only the newest of several overlapping reads: `begin()` before each
 * request, and drop the answer unless `isCurrent()` still holds for it.
 * `invalidate()` drops whatever is in flight (for example on switching
 * organisation).
 */
export function createLatestRequest(): {
  begin: () => number
  isCurrent: (request: number) => boolean
  invalidate: () => void
} {
  let latest = 0
  return {
    begin: (): number => {
      latest += 1
      return latest
    },
    isCurrent: (request: number): boolean => request === latest,
    invalidate: (): void => {
      latest += 1
    },
  }
}
