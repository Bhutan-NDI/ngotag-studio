import type { OrganisationInvitation } from './invitationContract'
import { invitationCopy } from '@/config/copy/invitations'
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

/**
 * Why a foundational-issuer invitation can't be approved, or null when it can.
 * The platform approves the designation along with the invitation, so it
 * refuses one with no designation, or whose designation is no longer pending
 * (ngotag-platform#192). Said up front, in place of an approval that would
 * always fail. The proposer withdraws it; anyone else refuses it.
 */
export function approvalBlocked(
  invitation: OrganisationInvitation,
  isMine: boolean,
): string | null {
  const { approvals } = invitationCopy
  const { state } = approvalDesignation(invitation)
  if (state === 'missing') {
    return approvals.cannotApproveMissing(isMine)
  }
  if (state === 'recorded' && invitation.designation?.status !== 'PENDING') {
    return approvals.cannotApproveClosed(isMine)
  }
  return null
}
