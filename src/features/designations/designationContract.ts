/**
 * The designation, as the screens read it (UX-EW-02 SCR-DSG-01 to SCR-DSG-05,
 * FLOW-ORG-02, EW-FLOW5-SD §4.1).
 *
 * No designation endpoints exist yet. This is the shape the screens need,
 * written from the specification; when the endpoints land, `designationApi.ts`
 * maps the response onto it and nothing else changes.
 */

/** PENDING until activation, then ACTIVE; WITHDRAWN is terminal (EW-FLOW5-SD §5.1). */
export type DesignationStatus = 'PENDING' | 'ACTIVE' | 'WITHDRAWN'

/**
 * Where a PENDING designation is waiting. The platform keeps one status; the
 * screens need to say whose move it is, so this is read from who has acted.
 */
export type DesignationStage =
  | 'AWAITING_APPROVAL'
  | 'AWAITING_OWNERSHIP'
  | 'AWAITING_AUTHORITY'
  | 'AWAITING_ACTIVATION'
  | 'ACTIVE'
  | 'WITHDRAWN'

/** Kind E: an organisation already on the platform. Kind N: a new one. */
export type DesignationKind = 'E' | 'N'

export interface Person {
  id: string
  name: string
}

/**
 * The person at the authority NDI has agreed with (FLOW-ORG-02 A1a). When the
 * designation is approved they are invited to become the organisation's owner.
 */
export interface Official {
  name: string
  email: string
}

/** One thing the authority may confirm: an entity type and the credential for it. */
export interface ScopePair {
  entityType: string
  credentialType: string
}

/** A scope pair that can be offered, and who holds it already, if anyone (P6). */
export interface ScopeOption extends ScopePair {
  heldBy?: string
}

/** Granted when the authority accepts; the authority can remove it at any time. */
export type NdiAccess = 'GRANTED' | 'REMOVED'

/**
 * Active, but requests in the authority's name are refused at use. The
 * designation itself is unchanged (FLOW-ORG-02 E9, E10).
 */
export type StopReason = 'IDENTITY_CHANGED' | 'ORGANISATION_UNAVAILABLE'

/** P8 runs for Kind E only: the official is the only one above member. */
export type CheckId = 'P2' | 'P3' | 'P4' | 'P5' | 'P6' | 'P8'

/** The flow's error ids for a failed check. */
export type CheckFailure = 'E1' | 'E2' | 'E3' | 'E4' | 'E5' | 'E16'

export interface ActivationCheck {
  id: CheckId
  result: 'PASS' | 'FAIL' | 'NOT_RUN'
  failure?: CheckFailure
  /** E3: the method found, or the namespace that can't be resolved. */
  observed?: string
  /** E3: true when the network is unseeded rather than the method wrong. */
  unseeded?: boolean
  /** E4: the entitlements the organisation is missing. */
  missing?: string[]
  /** E5: the authority already designated for the entity type. */
  incumbent?: string
  incumbentEntityType?: string
  /** E16: the other accounts with more than member access, and their roles. */
  accounts?: { name: string; role: string }[]
}

/**
 * After the checks pass, NDI lists the authority on its public list of trusted
 * organisations (FLOW-ORG-02 step 4a). These are the ways that can fail.
 */
export type RegistryProblem = 'E17' | 'E18' | 'E19' | 'E21'

export interface RegistryOutcome {
  problem: RegistryProblem
  /** E19: why the list refused. */
  reason?: string
}

/**
 * Whether "Re-run checks" is offered. E17 is retried by the platform itself,
 * and E18 must not be switched on until another organisation's listing is put
 * right, so neither offers it.
 */
export const registryAllowsRerun = (outcome: RegistryOutcome | null): boolean =>
  outcome === null || outcome.problem === 'E19' || outcome.problem === 'E21'

export interface Designation {
  id: string
  kind: DesignationKind
  organisation: { id: string; name: string }
  /** The OWNER who must accept, named so a member knows who can act. */
  ownerName: string
  /** Kind E: who NDI agreed to hand the organisation to. Null for Kind N. */
  official: Official | null
  /**
   * Kind E: when the official accepted the OWNER invitation sent on approval
   * (FLOW-ORG-02 A1a). Until then the designation waits for them (E15).
   */
  ownershipTakenAt: string | null
  /** Kind E: the official declined the OWNER invitation, which ended it (E14). */
  ownershipDeclinedAt: string | null
  /**
   * When the organisation was taken off NDI's public list of trusted
   * organisations because the designation was never switched on (E20).
   */
  delistedAt: string | null
  scope: ScopePair[]
  /** Free text, with a reference. NDI records it; it does not adjudicate it. */
  legalBasis: string
  legalReference: string
  status: DesignationStatus
  proposedBy: Person
  proposedAt: string
  approvedBy: Person | null
  approvedAt: string | null
  acceptedBy: Person | null
  acceptedAt: string | null
  withdrawnBy: Person | null
  withdrawnAt: string | null
  withdrawReason: string | null
  /** A decline by the authority's officer rather than an NDI withdrawal. */
  declinedByAuthority: boolean
  activatedAt: string | null
  /** The last activation attempt, once there has been one. */
  activation: ActivationCheck[] | null
  /** Set when the checks passed but the listing failed; nothing is on. */
  registry: RegistryOutcome | null
  ndiAccess: NdiAccess
  ndiAccessChangedAt: string | null
  stop: StopReason | null
  /** Entity types whose artefacts are adopted. None until FLOW-ORG-03. */
  adoptedEntityTypes: string[]
  /** Names of the administrators who can approve it: everyone but the proposer. */
  approvers: string[]
  /** The approver asked the proposer for more; it changes nothing (FLOW-ORG-02 A1). */
  infoRequest: { by: Person; question: string; at: string } | null
}

/**
 * SCR-DSG-03, "Identity not confirmed" (FLOW-ORG-02 A2): a Kind E official
 * whose account isn't anchored can read the proposal but not decide on it.
 * Kind N has confirmed already, by accepting its invitation.
 */
export const mustConfirmIdentity = (
  designation: Designation,
  identityConfirmed: boolean,
): boolean => designation.kind === 'E' && !identityConfirmed

export function stageOf(designation: Designation): DesignationStage {
  if (designation.status === 'WITHDRAWN') {
    return 'WITHDRAWN'
  }
  if (designation.status === 'ACTIVE') {
    return 'ACTIVE'
  }
  if (!designation.approvedBy) {
    return 'AWAITING_APPROVAL'
  }
  // Kind E: the official named on the proposal takes ownership first (E15).
  if (designation.kind === 'E' && designation.ownershipTakenAt === null) {
    return 'AWAITING_OWNERSHIP'
  }
  return designation.acceptedBy ? 'AWAITING_ACTIVATION' : 'AWAITING_AUTHORITY'
}

/**
 * Stand-in for the proposer's id in the dummy data: the proposer is "you",
 * whoever you are signed in as. DUMMY — goes with `designationMock.ts`.
 */
export const MOCK_SELF_ID = 'mock-self'

/** E7: the proposer never approves their own proposal. */
export function isProposer(
  designation: Designation,
  accountId: string | null | undefined,
): boolean {
  return (
    designation.proposedBy.id === MOCK_SELF_ID ||
    (Boolean(accountId) && designation.proposedBy.id === accountId)
  )
}

const DAY_MS = 24 * 60 * 60 * 1000

/** Whole days since an ISO date. Null when there is no usable date. */
export function daysSince(
  iso: string | null,
  now: number = Date.now(),
): number | null {
  if (!iso) {
    return null
  }
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) {
    return null
  }
  return Math.max(0, Math.floor((now - then) / DAY_MS))
}

/** "9 Dec 2026", or a dash when there is no date. */
export function shortDate(iso: string | null): string {
  if (!iso) {
    return '—'
  }
  const date = new Date(iso)
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
}

/** The entity types a scope covers, each once, in order. */
export function entityTypesOf(scope: ScopePair[]): string[] {
  return Array.from(new Set(scope.map((pair) => pair.entityType)))
}

/** Every check passed. */
export function allChecksPassed(checks: ActivationCheck[] | null): boolean {
  return (
    Array.isArray(checks) &&
    checks.length > 0 &&
    checks.every((check) => check.result === 'PASS')
  )
}

/** A problem a call can come back with; the screens show one line for each. */
export type DesignationProblem =
  | 'NOT_FOUND'
  | 'WRONG_STATE'
  | 'SELF_APPROVAL'
  | 'NOT_ALLOWED'
  | 'UNREACHABLE'

export type DesignationResult<T> =
  | { ok: true; value: T }
  | { ok: false; problem: DesignationProblem }

/** "Sole proprietorships" to "sole proprietorship", for a sentence that says "a …". */
export function singularOf(plural: string): string {
  const lower = plural.toLowerCase()
  if (lower.endsWith('ies')) {
    return `${lower.slice(0, -3)}y`
  }
  if (lower.endsWith('sses')) {
    return lower.slice(0, -2)
  }
  return lower.endsWith('s') ? lower.slice(0, -1) : lower
}

/** "a, b and c". */
function joinWith(words: string[], last: string): string {
  if (words.length <= 1) {
    return words.join('')
  }
  return `${words.slice(0, -1).join(', ')} ${last} ${words[words.length - 1]}`
}

/** "sole proprietorships and partnerships": the scope as a phrase in a sentence. */
export function entityTypesText(scope: ScopePair[]): string {
  return joinWith(
    entityTypesOf(scope).map((type) => type.toLowerCase()),
    'and',
  )
}

/** "a sole proprietorship or a partnership": what one of them is. */
export function singularChoice(scope: ScopePair[]): string {
  return joinWith(
    entityTypesOf(scope).map((type) => `a ${singularOf(type)}`),
    'or',
  )
}

/** "Sole proprietorships — Trade Licence": one pair, as the prototype writes it. */
export const scopeLine = (pair: ScopePair): string =>
  `${pair.entityType} — ${pair.credentialType}`

/** Every pair on one line, separated by semicolons. */
export const scopeText = (scope: ScopePair[]): string =>
  scope.map(scopeLine).join('; ')
