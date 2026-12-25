import type { ApiFailure } from '@/features/signup/signupContract'

/**
 * Agency (Kind O) and platform-admin (Kind A) invitations, as the platform
 * serves them: FLOW-ONB-02 v0.8 §7.2 and Annex C, implemented in
 * ngotag-platform PR #157 (apps/organization/src/organisation-invitations).
 * These types mirror that PR's organisation-invitations.types.ts.
 */

export type InvitationKind = 'ORGANISATION' | 'PLATFORM_ADMIN'

export type InvitationStatus =
  | 'PENDING_APPROVAL'
  | 'PENDING'
  | 'ACCEPTED'
  | 'DECLINED'
  | 'REJECTED'
  | 'EXPIRED'
  | 'REVOKED'
  | 'VOID'

export type InvitationPurpose =
  | 'FOUNDATIONAL_ISSUER'
  | 'ACCREDITATION'
  | 'BUSINESS_REGISTRATION'

/**
 * The designation a foundational-issuer invitation creates, as the platform's
 * list and invitee routes return it (platform #192). Null or absent for any
 * other purpose.
 */
export interface InvitationDesignation {
  id: string
  /** PENDING · ACTIVE · WITHDRAWN. */
  status: string
  legalBasis: string
  scope: DesignationScopeItem[]
}

/** The Annex C.1 record, as an admin sees it. Dates arrive as ISO strings. */
export interface OrganisationInvitation {
  id: string
  createDateTime: string
  createdBy: string
  /**
   * REQUESTED from the list route (not in Annex C, and not in #159): the
   * proposer's and the questioner's display names, so SCR-INV-02 can name the
   * issuer. Absent until the platform sends them; the screens fall back to a
   * generic label.
   */
  createdByName?: string | null
  infoRequestedByName?: string | null
  /** The designation this invitation carries, for a foundational issuer. */
  designationId?: string | null
  kind: InvitationKind
  email: string
  status: InvitationStatus
  orgName: string | null
  registrationNumber: string | null
  purpose: InvitationPurpose | null
  purposeNote: string | null
  designation?: InvitationDesignation | null
  requiresApproval: boolean
  approvedBy: string | null
  approvedAt: string | null
  approvalDeadline: string | null
  rejectedBy: string | null
  rejectedAt: string | null
  rejectReason: string | null
  infoRequestedBy: string | null
  infoRequestedAt: string | null
  infoRequest: string | null
  infoRespondedAt: string | null
  infoResponse: string | null
  issuedByRoot: boolean
  sentAt: string | null
  lastSentAt: string | null
  expiresAt: string | null
  acceptedAt: string | null
  declinedAt: string | null
  revokedAt: string | null
  voidedAt: string | null
}

/** What an invitee may see of their own invitation (PR #157 InviteeView). */
export interface InviteeView {
  id: string
  kind: InvitationKind
  status: InvitationStatus
  /** The inviter's display name; null for an invitation the root account issued. */
  invitedBy: string | null
  orgName: string | null
  registrationNumber: string | null
  purpose: InvitationPurpose | null
  purposeNote: string | null
  designation?: InvitationDesignation | null
  expiresAt: string | null
  /** The organisation registered with this invitation, if any. */
  registeredOrgId?: string | null
}

/** POST /platform/organisation-invitations and …/:id/approve. */
export interface CreateInvitationResult {
  invitation: OrganisationInvitation
  /** False when a live invitation for this address (and purpose) already existed. */
  created: boolean
  /** E8: false when the email could not be delivered; absent while awaiting approval. */
  delivered?: boolean
}

/** What SCR-INV-01 tells the admin about an invitation just sent or queued. */
export interface SentOutcome {
  tone: 'success' | 'danger'
  /** Which of the four results this is, for the actions the result offers. */
  state: 'queued' | 'sent' | 'notDelivered' | 'existing'
  title: string
  message: string
  /** Said after the message: what happened to the invitation being corrected. */
  note?: string
}

/** GET /platform/organisation-invitations (PR #159): one page, newest first. */
export interface InvitationPage {
  totalItems: number
  pageNumber: number
  pageSize: number
  items: OrganisationInvitation[]
  /** False when the platform sent no `totalItems`, so the total is a guess. */
  hasTotal: boolean
}

/** Reads a list response; a bare array (the shape first proposed) still works. */
export const readInvitationPage = (data: unknown): InvitationPage => {
  if (Array.isArray(data)) {
    return {
      totalItems: data.length,
      pageNumber: 1,
      pageSize: data.length,
      items: data as OrganisationInvitation[],
      // A bare array is the whole list.
      hasTotal: true,
    }
  }
  const page = (data ?? {}) as Partial<InvitationPage>
  const items = Array.isArray(page.items) ? page.items : []
  const hasTotal = typeof page.totalItems === 'number'
  return {
    totalItems:
      typeof page.totalItems === 'number' ? page.totalItems : items.length,
    pageNumber: typeof page.pageNumber === 'number' ? page.pageNumber : 1,
    pageSize: typeof page.pageSize === 'number' ? page.pageSize : items.length,
    items,
    hasTotal,
  }
}

/**
 * Whether to stop reading pages. With the platform's total, stop once that
 * many are in hand; without one, a page that came back short is the last, and
 * a full page means there may be more.
 */
export const isLastPage = (
  page: InvitationPage,
  collected: number,
  requestedSize: number,
): boolean => {
  if (page.items.length === 0) {
    return true
  }
  return page.hasTotal
    ? collected >= page.totalItems
    : page.items.length < requestedSize
}

/** One (entity type, credential type) pair of a designation's scope (platform #192). */
export interface DesignationScopeItem {
  entityType: string
  credentialType: string
}

/** The platform's limit on the legal basis text (platform #192). */
export const MAX_LEGAL_BASIS = 2000

export interface CreateInvitationInput {
  kind: InvitationKind
  email: string
  orgName?: string
  registrationNumber?: string
  purpose?: InvitationPurpose
  purposeNote?: string
  /**
   * FOUNDATIONAL_ISSUER only, and required there (platform #192): the
   * invitation creates the designation, so what it covers and its legal basis
   * are approved with it. The platform refuses both for any other purpose.
   */
  legalBasis?: string
  scope?: DesignationScopeItem[]
  /** Root-issued Kind A only (S9, S10): the custodians present, and a reason if given. */
  rootCustodians?: string[]
  rootReason?: string
}

/** The platform's error codes (`error` / `code` in the response body). */
export const INVITATION_ERROR = {
  E1: 'INVITATION_E1_NOT_AUTHORISED',
  E3: 'INVITATION_E3_ALREADY_PLATFORM_ADMIN',
  E4: 'INVITATION_E4_EXPIRED',
  E5: 'INVITATION_E5_REVOKED',
  E6: 'INVITATION_E6_VOID',
  E7: 'INVITATION_E7_ALREADY_ACCEPTED',
  E11: 'INVITATION_E11_SELF_APPROVAL',
  E12: 'INVITATION_E12_NO_SECOND_ADMIN',
  E13: 'INVITATION_E13_ROOT_CANNOT_APPROVE',
  E14: 'INVITATION_E14_ROOT_OUTSIDE_S9',
  E15: 'INVITATION_E15_IDENTITY_NOT_CONFIRMED',
  E16: 'INVITATION_E16_REASON_REQUIRED',
  E17: 'INVITATION_E17_DIFFERENT_ADDRESS',
  E18: 'INVITATION_E18_EMAIL_NOT_VERIFIED',
  NOT_FOUND: 'INVITATION_NOT_FOUND',
  WRONG_STATE: 'INVITATION_WRONG_STATE',
  INVALID_REQUEST: 'INVITATION_INVALID_REQUEST',
  SCOPE_TOO_MANY_CREDENTIAL_TYPES: 'INVITATION_SCOPE_TOO_MANY_CREDENTIAL_TYPES',
} as const

export type InvitationErrorKey = keyof typeof INVITATION_ERROR

/**
 * What a failed invitation call means for the screen. `offline` and
 * `unavailable` (E9) are retryable with the link unchanged; `unknown` covers
 * any code the platform adds later.
 */
export type InvitationProblem =
  | InvitationErrorKey
  | 'offline'
  | 'unavailable'
  | 'signedOut'
  | 'unknown'

export function classifyInvitationFailure(
  failure: ApiFailure | undefined,
): InvitationProblem {
  if (!failure) {
    return 'unknown'
  }
  if (failure.kind === 'network') {
    return 'offline'
  }
  for (const [key, code] of Object.entries(INVITATION_ERROR)) {
    if (failure.codes.includes(code)) {
      return key as InvitationErrorKey
    }
  }
  if (failure.statusCode === 401) {
    return 'signedOut'
  }
  if (failure.statusCode >= 500) {
    return 'unavailable'
  }
  if (failure.statusCode === 404) {
    return 'NOT_FOUND'
  }
  // A malformed id is refused by the platform's UUID check with a bare 400:
  // there is no such invitation, so retrying can never help.
  if (failure.statusCode === 400 && /uuid/i.test(failure.message ?? '')) {
    return 'NOT_FOUND'
  }
  return 'unknown'
}

/**
 * Whole days left until a deadline, rounded up so "1 day" means "some of
 * today and tomorrow". Never negative. Null when there is no deadline.
 */
export function daysLeft(
  deadline: string | null,
  now: Date = new Date(),
): number | null {
  if (!deadline) {
    return null
  }
  const ms = new Date(deadline).getTime() - now.getTime()
  if (Number.isNaN(ms)) {
    return null
  }
  return Math.max(0, Math.ceil(ms / (24 * 60 * 60 * 1000)))
}

/** The screen an invitee lands on from SCR-INV-04, by the state of the invitation. */
export type InviteeState =
  | 'open'
  | 'accepted'
  | 'declined'
  | 'expired'
  | 'revoked'
  | 'void'

export function inviteeStateOf(status: InvitationStatus): InviteeState {
  switch (status) {
    case 'PENDING':
      return 'open'
    case 'ACCEPTED':
      return 'accepted'
    case 'DECLINED':
      return 'declined'
    case 'EXPIRED':
      return 'expired'
    case 'VOID':
      return 'void'
    // An invitee only ever sees PENDING or later; anything before or beside
    // it reads as no longer valid (E5), which says nothing about why.
    default:
      return 'revoked'
  }
}

/**
 * Who the signed-in person is, for choosing screens (ngotag-platform #157:
 * GET /users/profile). These flags only choose screens; the platform still
 * enforces every rule.
 *
 * - isRootAccount: the custodian form, never the approvals screen (S9, E13).
 *   A stand-in (the PLATFORM_ADMIN_EMAIL account) until the root account
 *   task defines it; the flag name won't change.
 * - isPlatformAdmin: also true for the root account, so check root first.
 * - isIdentityConfirmed: false means show "Confirm your identity" before the
 *   person runs into E15 (P9). Always true for the root account.
 */
export interface PlatformAccount {
  id: string | null
  isRootAccount: boolean
  isPlatformAdmin: boolean
  isIdentityConfirmed: boolean
}

/** Keep the first of each id: pages read one after another can overlap. */
export function dedupeById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>()
  return items.filter((item) => {
    if (seen.has(item.id)) {
      return false
    }
    seen.add(item.id)
    return true
  })
}

export function readPlatformAccount(profile: unknown): PlatformAccount {
  const p = (profile ?? {}) as Record<string, unknown>
  return {
    id: typeof p.id === 'string' ? p.id : null,
    isRootAccount: p.isRootAccount === true,
    isPlatformAdmin: p.isPlatformAdmin === true,
    // Absent means an older platform without the flag: don't block on it,
    // the platform's E15 still catches an unconfirmed account.
    isIdentityConfirmed: p.isIdentityConfirmed !== false,
  }
}
