import type { ApiFailure } from './signupContract'
import { isInvitationReturn } from './signupSession'

/**
 * Whether public (self-service) sign-up is open, and who may still sign up
 * when it is not (Asana "Part 1 — Show the invitation-only state on the
 * sign-up page"; UX-EW-01 SCR-ONB-01 "Disabled / no permission").
 *
 * Production launches invitation-only. The platform enforces it; this setting
 * only decides what Studio shows. It is read at build time like every
 * NEXT_PUBLIC_ variable, so it must be set to match the platform in each
 * environment: on in Dev and QA, off in Production.
 */

/**
 * The error `code` the platform answers a sign-up with when public sign-up is
 * off, so a setting that doesn't match the platform still lands on the
 * invitation-only screen.
 *
 * Confirmed by the platform (ngotag-platform #174): POST /auth/verification-mail
 * answers an uninvited address with 403 and this code. That includes an
 * uninvited address that already has an account, so the invitation-only screen
 * covers it too.
 */
export const SIGN_UP_DISABLED_CODE = 'SIGN_UP_DISABLED'

/**
 * Open unless the setting says exactly "false". A build that never set it
 * behaves as before, and the platform still refuses sign-up where it is off.
 */
export function selfServiceSignUpEnabled(
  setting: string | undefined = process.env
    .NEXT_PUBLIC_SELF_SERVICE_SIGNUP_ENABLED,
): boolean {
  return setting?.trim().toLowerCase() !== 'false'
}

/** What a page knows about where a person came from. */
interface Arrival {
  redirectTo?: string | null
  invitationId?: string | null
}

/**
 * Someone who followed an invitation: a colleague invitation (`invitationId`)
 * or an agency or administrator invitation (`redirectTo` back to
 * `/organisation-invitations/<id>`). They must still be able to create their
 * account while public sign-up is off (FLOW-ONB-02 A1).
 */
export function arrivedFromInvitation(arrival: Arrival): boolean {
  return (
    Boolean(arrival.invitationId) ||
    isInvitationReturn(arrival.redirectTo ?? null)
  )
}

/** Show the invitation-only state instead of the sign-up form. */
export function signUpClosedFor(
  arrival: Arrival,
  setting?: string | undefined,
): boolean {
  return !selfServiceSignUpEnabled(setting) && !arrivedFromInvitation(arrival)
}

/**
 * Where "Create an account" on the sign-in page goes, or null when the link
 * is hidden: while public sign-up is off it stays only on the way back to an
 * agency or administrator invitation. That link carries the return path, so
 * the sign-up page recognises the invitee; the marketplace round trip keeps
 * its own `redirectTo` and `clientAlias` as before.
 */
export function signUpLinkFor(
  arrival: { redirectTo?: string | null; clientAlias?: string | null },
  setting?: string | undefined,
): string | null {
  const { redirectTo, clientAlias } = arrival
  const returningToInvitation = isInvitationReturn(redirectTo ?? null)
  if (!selfServiceSignUpEnabled(setting) && !returningToInvitation) {
    return null
  }
  if (redirectTo && clientAlias) {
    return `/sign-up?redirectTo=${encodeURIComponent(redirectTo)}&clientAlias=${clientAlias}`
  }
  if (redirectTo && returningToInvitation) {
    return `/sign-up?redirectTo=${encodeURIComponent(redirectTo)}`
  }
  return '/sign-up'
}

/** The platform refused a sign-up because public sign-up is off. */
export function isSignUpDisabledFailure(failure: ApiFailure): boolean {
  return (
    failure.kind === 'http' && failure.codes.includes(SIGN_UP_DISABLED_CODE)
  )
}

/**
 * The platform's refusal should become the invitation-only page. An invitee is
 * never shown it, whatever the platform says: their own message stays.
 */
export function showsInvitationOnlyFor(
  failure: ApiFailure,
  arrival: Arrival,
): boolean {
  return isSignUpDisabledFailure(failure) && !arrivedFromInvitation(arrival)
}
