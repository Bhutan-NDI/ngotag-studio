import { type OrganisationInvitation } from './invitationContract'
import { scopeKey } from './scopeOptions'

/**
 * The form fields a corrected invitation keeps; the address is re-entered.
 * `replaces` names the invitation to withdraw once the new one exists, so
 * abandoning the form leaves the original in place. A foundational issuer's
 * legal basis and scope come with it, because the platform requires both on
 * the new invitation.
 */
export const correctionQuery = (invitation: OrganisationInvitation): string => {
  const params = new URLSearchParams({ replaces: invitation.id })
  if (invitation.orgName) {
    params.set('orgName', invitation.orgName)
  }
  if (invitation.registrationNumber) {
    params.set('registrationNumber', invitation.registrationNumber)
  }
  if (invitation.purpose) {
    params.set('purpose', invitation.purpose)
  }
  if (invitation.purposeNote) {
    params.set('purposeNote', invitation.purposeNote)
  }
  const { designation } = invitation
  if (designation) {
    params.set('legalBasis', designation.legalBasis)
    designation.scope.forEach((pair) => params.append('scope', scopeKey(pair)))
  }
  return params.toString()
}
