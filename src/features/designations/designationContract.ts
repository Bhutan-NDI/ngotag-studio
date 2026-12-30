/**
 * The designation, as the screens read it (UX-EW-02 SCR-DSG-01 to SCR-DSG-05,
 * FLOW-ORG-02, EW-FLOW5-SD §4.1).
 *
 * This is the shape the screens need, written from the specification. The
 * platform's answers are mapped onto it: `authorityDesignation.ts` for the
 * authority's screens, `platformDesignation.ts` for the administrator's.
 */

import {
  SCOPE_CHOICES,
  scopeLines,
} from '@/features/platformInvitations/scopeOptions'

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
export type CheckId = 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6' | 'P8'

/** The flow's error ids for a failed check. */
export type CheckFailure = 'E1' | 'E2' | 'E3' | 'E4' | 'E5' | 'E16'

/** Who puts a failed check right. */
export type Resolver = 'NDI' | 'ORGANISATION' | 'OFFICIAL'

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
  /** E5: that authority's designation, to open from here. */
  incumbentId?: string
  /** E16: the other accounts with more than member access, and their roles. */
  accounts?: { name: string; role: string }[]
  /** The platform's own words, where the specification has no sentence for it. */
  message?: string
  /** Set when it isn't who usually resolves this failure. */
  resolvedBy?: Resolver
}

/** Every check passed; Kind E also runs P8, the official as the only owner. */
export const passedChecks = (kind: DesignationKind): ActivationCheck[] =>
  (kind === 'E'
    ? (['P2', 'P3', 'P4', 'P5', 'P6', 'P8'] as const)
    : (['P2', 'P3', 'P4', 'P5', 'P6'] as const)
  ).map((id) => ({ id, result: 'PASS' as const }))

/**
 * What can stop a designation after its checks pass (FLOW-ORG-02 steps 4 to
 * 5). E17 to E21 are the listing on NDI's public list of trusted organisations.
 */
export type HeldBackProblem =
  | 'E17'
  | 'E18'
  | 'E19'
  | 'E21'
  /** Step 4: NDI's service account couldn't take up the access it was given. */
  | 'NDI_ACCESS'
  /** E20: it was listed, wasn't switched on, and has been taken off again. */
  | 'TAKEN_OFF'
  /** E20, unfinished: it wasn't switched on and is still on the list. */
  | 'STILL_LISTED'

export interface HeldBack {
  problem: HeldBackProblem
  /** The platform's reason. */
  reason?: string
}

/** Whether what stopped it is about the public list, rather than NDI's access. */
export const isListingProblem = ({ problem }: HeldBack): boolean =>
  problem !== 'NDI_ACCESS'

/**
 * Whether "Re-run checks" is offered. E18 must not be switched on until
 * another organisation's listing is put right. The specification has the
 * platform retry E17 by itself; it doesn't yet (ngotag-platform #235), so an
 * administrator can.
 */
export const mayRerun = (heldBack?: HeldBack | null): boolean =>
  heldBack?.problem !== 'E18'

export interface Designation {
  id: string
  kind: DesignationKind
  organisation: { id: string; name: string }
  /** The platform gave only the organisation's id, so its name is a stand-in. */
  organisationUnnamed?: boolean
  /** The OWNER who must accept, named so a member knows who can act. Empty when not known. */
  ownerName: string
  /** Kind E: who NDI agreed to hand the organisation to. Null for Kind N. */
  official: Official | null
  /**
   * Kind E: when the official accepted the OWNER invitation sent on approval
   * (FLOW-ORG-02 A1a). Until then the designation waits for them (E15).
   */
  ownershipTakenAt: string | null
  /** The platform doesn't say whether the official has taken ownership yet. */
  ownershipUnknown?: boolean
  /** On an approval: whether the official's invitation email went. */
  handoverEmailSent?: boolean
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
  /** The second administrator refused it (E12). Absent on the sample data. */
  refused?: boolean
  /** A decline by the authority's officer rather than an NDI withdrawal. */
  declinedByAuthority: boolean
  activatedAt: string | null
  /** The last activation attempt, once there has been one. */
  activation: ActivationCheck[] | null
  /** When they were last run from this page. The platform doesn't keep it. */
  checkedAt?: string
  /** Set when the checks passed but a later step failed; nothing is on. */
  heldBack?: HeldBack | null
  ndiAccess: NdiAccess
  ndiAccessChangedAt: string | null
  stop: StopReason | null
  /** Entity types whose artefacts are adopted. None until FLOW-ORG-03. */
  adoptedEntityTypes: string[]
  /** Names of the administrators who can approve it: everyone but the proposer. */
  approvers: string[]
  /** The approver asked the proposer for more; it changes nothing (FLOW-ORG-02 A1). */
  infoRequest: {
    by: Person
    question: string
    at: string
    /** The proposer's reply, once there is one. */
    answer?: string | null
  } | null
  /** Who is looking, as the platform sees them. Absent on the sample data. */
  viewer?: AuthorityViewer
}

/**
 * Whether the person reading SCR-DSG-03 can decide. Only an owner can, and
 * only once their identity is confirmed (FLOW-ORG-02 A2); the platform checks
 * both again on the decision.
 */
export interface AuthorityViewer {
  isOwner: boolean
  identityConfirmed: boolean
}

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
  // Both are needed before activation (P2). Kind N has accepted by its
  // invitation and still has NDI's access to grant (FLOW-ORG-02 step 2).
  return designation.acceptedBy && designation.ndiAccess === 'GRANTED'
    ? 'AWAITING_ACTIVATION'
    : 'AWAITING_AUTHORITY'
}

/**
 * Whether the organisation is shown it at all: not before NDI has approved it
 * and the official has taken ownership, nor a handover that official declined
 * (E14), which was never the organisation's.
 */
export function isShownToAuthority(designation: Designation): boolean {
  switch (stageOf(designation)) {
    case 'AWAITING_APPROVAL':
    case 'AWAITING_OWNERSHIP':
      return false
    case 'WITHDRAWN':
      return !designation.ownershipDeclinedAt
    default:
      return true
  }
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

/**
 * An entity type in words: "PRIVATE_LIMITED_COMPANY" is "Private limited
 * companies". One that isn't on the list shows as the platform holds it.
 */
export const entityTypeLabel = (entityType: string): string =>
  SCOPE_CHOICES.find((choice) => choice.entityType === entityType)
    ?.entityTypeLabel ?? entityType

/** The entity types a scope covers, in words, each once, in order. */
export function entityTypesOf(scope: ScopePair[]): string[] {
  return Array.from(
    new Set(scope.map((pair) => entityTypeLabel(pair.entityType))),
  )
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
  | 'IDENTITY_NOT_CONFIRMED'
  | 'NDI_NOT_READY'
  /** NDI's service account hasn't joined yet; trying again finishes it. */
  | 'NDI_NOT_ACCEPTED'
  /** The platform's own organisation is never designated. */
  | 'PROTECTED_ORGANISATION'
  /** The platform refused what was sent, so nothing changed. */
  | 'INVALID'
  | 'UNREACHABLE'
  /** Another submission is already running the checks. */
  | 'ALREADY_RUNNING'
  /** Something the checks read was out of reach, so they gave no result. */
  | 'CHECKS_UNREAD'
  /** The answer to a submission was lost, so how it ended isn't known. */
  | 'UNKNOWN_OUTCOME'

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
  scopeLines([pair]).join('')

/** Every pair on one line, separated by semicolons. */
export const scopeText = (scope: ScopePair[]): string =>
  scope.map(scopeLine).join('; ')
