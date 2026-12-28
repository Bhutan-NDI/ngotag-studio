import type {
  CreateInvitationResult,
  InvitationProblem,
  SentOutcome,
} from './invitationContract'
import { blockedActionLine, safetyLine } from '@/features/identity/strings'

import { invitationCopy } from '@/config/copy/invitations'

/**
 * Where "Confirm your identity" (SCR-ONB-06, PR #54) lives. It takes
 * `returnTo` and `action` and sends the person back when they are done.
 * Once #54 is merged this can import its own path constant instead.
 */
export const CONFIRM_IDENTITY_ROUTE = '/profile/confirm-identity'

/** Which blocked action an E15 interrupted, for its wording and safety line. */
export type IdentityAction =
  | 'create'
  | 'approve'
  | 'accept'
  | 'designate'
  | 'activate'

/** The names #54 accepts for the action the person was about to take. */
const CONFIRM_IDENTITY_ACTION: Record<IdentityAction, string> = {
  create: 'invite',
  approve: 'approve-invitation',
  accept: 'accept-invitation',
  designate: 'manage-designation',
  activate: 'activate-designation',
}

/**
 * The page the person is on, query string included, as the way back from
 * "Confirm your identity". Without the query, a form that is filled from it
 * (such as "Correct the address") comes back empty. `search` is the browser's
 * own, with or without its leading "?".
 */
export function returnPathOf(pathname: string, search: string): string {
  const query = search.startsWith('?') ? search.slice(1) : search
  return query ? `${pathname}?${query}` : pathname
}

/** The "Confirm your identity" address for an interrupted action. */
export function confirmIdentityHref(
  returnTo: string,
  action: IdentityAction,
): string {
  const params = new URLSearchParams({
    returnTo,
    action: CONFIRM_IDENTITY_ACTION[action],
  })
  return `${CONFIRM_IDENTITY_ROUTE}?${params.toString()}`
}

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
    case 'designate':
      return {
        message: blockedActionLine['manage-designation'],
        safety: safetyLine['manage-designation'],
      }
    case 'activate':
      return {
        message: blockedActionLine['activate-designation'],
        safety: safetyLine['activate-designation'],
      }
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
    case 'SCOPE_TOO_MANY_CREDENTIAL_TYPES':
      return errors.scopeTooMany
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

const inviteCopy = invitationCopy.invite

/**
 * What to tell the admin about an invitation that was just sent or queued.
 * It is shown in a pop-up, because on a long form a banner at the top is
 * scrolled out of sight and the admin can't tell whether anything was sent.
 */
export function sentOutcome({
  invitation,
  created,
  delivered,
}: CreateInvitationResult): SentOutcome {
  if (!created) {
    return {
      tone: 'success',
      state: 'existing',
      title: inviteCopy.alreadyLiveTitle,
      message: inviteCopy.alreadyLive,
    }
  }
  if (invitation.status === 'PENDING_APPROVAL') {
    return {
      tone: 'success',
      state: 'queued',
      title: inviteCopy.sentQueuedTitle,
      message: inviteCopy.sentQueued,
    }
  }
  if (delivered === false) {
    // E8 is not an error: the invitation exists, the email didn't arrive.
    return {
      tone: 'danger',
      state: 'notDelivered',
      title: inviteCopy.sentNotDeliveredTitle,
      message: inviteCopy.sentNotDelivered(invitation.email),
    }
  }
  return {
    tone: 'success',
    state: 'sent',
    title: inviteCopy.sentDeliveredTitle,
    message: inviteCopy.sentDelivered,
  }
}
