import {
  type InviteeView,
  inviteeStateOf,
} from '@/features/platformInvitations/invitationContract'

/**
 * FLOW-ORG-02 step 1: the official who accepted a foundational-issuer
 * invitation registers the organisation it names. `POST /orgs/` takes the
 * invitation's id, which is what lets them through and links the organisation
 * to the designation (ngotag-platform #205).
 */
export interface InvitedRegistration {
  invitationId: string
  /** The platform refuses any other name. */
  name: string
  /** Set once an organisation was recorded on the invitation, finished or not. */
  registeredOrgId: string | null
}

/** Null when this invitation isn't one to register an organisation with. */
export function invitedRegistrationOf(
  view: InviteeView,
): InvitedRegistration | null {
  if (
    view.purpose !== 'FOUNDATIONAL_ISSUER' ||
    inviteeStateOf(view.status) !== 'accepted' ||
    !view.orgName
  ) {
    return null
  }
  return {
    invitationId: view.id,
    name: view.orgName,
    registeredOrgId: view.registeredOrgId ?? null,
  }
}

export type AfterRefusal = 'continue-setup' | 'not-set-up' | 'show-message'

/** What to do when the platform refuses an invited registration. */
export function afterRefusal(
  statusCode: number | undefined,
  registeredOrgId: string | null,
): AfterRefusal {
  // Already registered and complete: the wallet is what comes next.
  if (statusCode === 409 && registeredOrgId) {
    return 'continue-setup'
  }
  // E11: what was created stays theirs, and sending it again finishes it.
  if (statusCode !== undefined && statusCode >= 500) {
    return 'not-set-up'
  }
  return 'show-message'
}
