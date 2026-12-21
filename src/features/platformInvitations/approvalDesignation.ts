import type { OrganisationInvitation } from './invitationContract'
import { scopeLines } from './scopeOptions'

export type ApprovalDesignation =
  | { state: 'none' }
  | { state: 'missing' }
  | { state: 'recorded'; lines: string[]; legalBasis: string }

/**
 * What the second administrator should read before approving a
 * foundational-issuer invitation: its scope in words and its legal basis.
 * "none" for any other invitation. "missing" when the platform holds no
 * designation for a foundational issuer, so a missing scope is never mistaken
 * for an empty one.
 */
export function approvalDesignation(
  invitation: OrganisationInvitation,
): ApprovalDesignation {
  if (
    invitation.kind !== 'ORGANISATION' ||
    invitation.purpose !== 'FOUNDATIONAL_ISSUER'
  ) {
    return { state: 'none' }
  }
  const { designation } = invitation
  if (!designation) {
    return { state: 'missing' }
  }
  return {
    state: 'recorded',
    lines: scopeLines(designation.scope),
    legalBasis: designation.legalBasis,
  }
}
