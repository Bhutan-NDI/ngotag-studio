import type { InvitationProblem } from './invitationContract'
import { invitationCopy } from '@/config/copy/invitations'

/**
 * Where "Confirm your identity" (SCR-ONB-06) lives. That screen is a separate
 * task ("Part 2 — Build the Confirm your identity screen"); until its route is
 * agreed this stays null, and E15 explains instead of linking to a dead page.
 * The screen is expected to take `returnTo` and send the person back.
 */
export const CONFIRM_IDENTITY_ROUTE: string | null = null

/** Which blocked action an E15 interrupted, for its wording and safety line. */
export type IdentityAction = 'create' | 'approve' | 'accept'

export function identityPrompt(action: IdentityAction): {
  message: string
  safety: string
} {
  const { identity } = invitationCopy
  switch (action) {
    case 'create':
      return { message: identity.toCreate, safety: identity.safeProposal }
    case 'approve':
      return { message: identity.toApprove, safety: identity.safeApproval }
    default:
      return { message: identity.toAccept, safety: identity.safeAcceptance }
  }
}

/**
 * The message for a failed admin action (SCR-INV-01 to SCR-INV-03). Paths
 * with their own screen state — E11, E15, E16 — are handled by the screens
 * themselves; this covers the rest, falling back to the platform's own
 * message, which carries the spec wording (PR #157).
 */
export function adminProblemMessage(
  problem: InvitationProblem,
  platformMessage?: string,
): string {
  const { errors } = invitationCopy
  switch (problem) {
    case 'E1':
      return errors.notAllowed
    case 'E3':
      return errors.alreadyAdmin
    case 'E12':
      return errors.noSecondAdmin
    case 'E13':
      return errors.rootCannotApprove
    case 'E14':
      return errors.rootOutsideS9
    case 'WRONG_STATE':
      return errors.wrongState
    case 'INVALID_REQUEST':
      return errors.invalid
    case 'offline':
      return errors.offline
    case 'unavailable':
      return errors.unavailable
    case 'signedOut':
      return errors.signedOut
    default:
      return platformMessage || errors.generic
  }
}
