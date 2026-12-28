/**
 * The authority's side of a designation, as the platform answers it
 * (`GET /orgs/:orgId/designations`, ngotag-platform #200), and how it maps
 * onto what the screens read. Free of React and of the network, so it can be
 * unit tested.
 */

import type {
  Designation,
  DesignationProblem,
  DesignationStatus,
  Person,
  ScopePair,
} from './designationContract'

import type { ApiFailure } from '@/features/signup/signupContract'

/** The platform's words for how a designation ended. Only two read differently here. */
const DECLINED = 'DECLINED'
const HANDOVER_DECLINED = 'HANDOVER_DECLINED'

/** The fields these screens use; the answer has more. */
export interface AuthorityDesignationView {
  id: string
  kind: 'NEW_ORGANISATION' | 'EXISTING_ORGANISATION'
  status: DesignationStatus
  orgId: string | null
  organisationName: string | null
  scope: ScopePair[]
  /** The legal basis with its reference, in one text. */
  legalBasis: string
  createDateTime: string
  proposedByName: string | null
  approvedByName: string | null
  approvedAt: string | null
  /** An account id: the platform gives no name for whoever accepted. */
  acceptedBy: string | null
  acceptedAt: string | null
  activatedAt: string | null
  withdrawnAt: string | null
  withdrawReason: string | null
  /** The person's own words, where the ending needed any. */
  reason: string | null
  /**
   * NDI's service account has its access: once active, it can send what was
   * adopted; before that, being offered it is enough.
   */
  ndiAccessGranted: boolean
  viewerIsOwner: boolean
  /** The platform refuses a decision from an account that hasn't confirmed. */
  viewerIdentityConfirmed: boolean
}

/** An unnamed person is shown as "NDI administrator" by `personName`. */
const named = (name: string | null): Person => ({ id: '', name: name ?? '' })

export function toDesignation(view: AuthorityDesignationView): Designation {
  const existing = view.kind === 'EXISTING_ORGANISATION'
  const handoverDeclined = view.withdrawReason === HANDOVER_DECLINED
  return {
    id: view.id,
    kind: existing ? 'E' : 'N',
    organisation: {
      id: view.orgId ?? '',
      name: view.organisationName ?? '',
    },
    // The platform doesn't name the owner yet; the screens word it without.
    ownerName: '',
    official: null,
    // The authority is only shown approved designations, and the platform
    // decides who may act on one, so nothing waits for the handover here.
    ownershipTakenAt: existing ? view.approvedAt : null,
    ownershipDeclinedAt: handoverDeclined ? view.withdrawnAt : null,
    delistedAt: null,
    scope: view.scope,
    legalBasis: view.legalBasis,
    legalReference: '',
    status: view.status,
    proposedBy: named(view.proposedByName),
    proposedAt: view.createDateTime,
    approvedBy: view.approvedAt ? named(view.approvedByName) : null,
    approvedAt: view.approvedAt,
    acceptedBy: view.acceptedBy ? { id: view.acceptedBy, name: '' } : null,
    acceptedAt: view.acceptedAt,
    withdrawnBy: null,
    withdrawnAt: view.withdrawnAt,
    withdrawReason: view.reason,
    declinedByAuthority: view.withdrawReason === DECLINED,
    activatedAt: view.activatedAt,
    activation: null,
    ndiAccess: view.ndiAccessGranted ? 'GRANTED' : 'REMOVED',
    ndiAccessChangedAt: null,
    stop: null,
    adoptedEntityTypes: [],
    approvers: [],
    infoRequest: null,
    viewer: {
      isOwner: view.viewerIsOwner,
      identityConfirmed: view.viewerIdentityConfirmed,
    },
  }
}

/** What a failed call means for the person, from the platform's own code first. */
export function problemOf(failure: ApiFailure): DesignationProblem {
  if (failure.kind === 'network') {
    return 'UNREACHABLE'
  }
  if (failure.codes.includes('IDENTITY_NOT_CONFIRMED')) {
    return 'IDENTITY_NOT_CONFIRMED'
  }
  if (failure.codes.includes('NDI_PRINCIPAL_NOT_CONFIGURED')) {
    return 'NDI_NOT_READY'
  }
  if (failure.codes.includes('NDI_ACCESS_NOT_ACCEPTED')) {
    return 'NDI_NOT_ACCEPTED'
  }
  if (failure.codes.includes('SELF_APPROVAL')) {
    return 'SELF_APPROVAL'
  }
  if (failure.codes.includes('PROTECTED_ORGANISATION')) {
    return 'PROTECTED_ORGANISATION'
  }
  switch (failure.statusCode) {
    case 400:
      return 'INVALID'
    case 403:
      return 'NOT_ALLOWED'
    case 404:
      return 'NOT_FOUND'
    case 409:
      return 'WRONG_STATE'
    default:
      return 'UNREACHABLE'
  }
}
