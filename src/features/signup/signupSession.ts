/**
 * What the sign-up screens hand to each other across page loads, kept in
 * sessionStorage so neither the address nor the set-password token rides in
 * a URL, a browser history entry or a Referer header.
 *
 * Every read and write tolerates storage being unavailable (private windows,
 * blocked site data): the screens then fall back to their "start again" or
 * address-free states rather than failing.
 */

import { SET_PASSWORD_LINK_TOKEN_PARAM } from './signupContract'
import { withEmail } from './emailFromLink'

const PENDING_KEY = 'studio.signup.pending'
const SET_PASSWORD_KEY = 'studio.signup.setPassword'

/** Where a sign-up started from, carried to the post-signup redirect. */
export interface SignUpOrigin {
  redirectTo?: string
  clientAlias?: string
  invitationId?: string
}

/** SCR-ONB-02 — the address a link was just sent to. */
export interface PendingSignUp extends SignUpOrigin {
  email: string
  /** The address is fixed (marketplace purchaser), so it can't be changed. */
  locked: boolean
}

/** SCR-ONB-04 — what the set-password page needs. */
export interface SetPasswordSession extends SignUpOrigin {
  email: string | null
  /** Null only until the platform issues set-password tokens. */
  token: string | null
}

function read<T>(key: string): T | null {
  try {
    const raw = window.sessionStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function write(key: string, value: unknown): void {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage unavailable: the next screen shows its fallback state.
  }
}

function remove(key: string): void {
  try {
    window.sessionStorage.removeItem(key)
  } catch {
    // Nothing to clear.
  }
}

export const signUpSession = {
  readPending: (): PendingSignUp | null => read<PendingSignUp>(PENDING_KEY),
  writePending: (value: PendingSignUp): void => write(PENDING_KEY, value),
  clearPending: (): void => remove(PENDING_KEY),

  readSetPassword: (): SetPasswordSession | null =>
    read<SetPasswordSession>(SET_PASSWORD_KEY),
  writeSetPassword: (value: SetPasswordSession): void =>
    write(SET_PASSWORD_KEY, value),
  clearSetPassword: (): void => remove(SET_PASSWORD_KEY),
}

/** Keep only the origin fields that are set. */
export function pickOrigin(source: {
  get: (key: string) => string | null
}): SignUpOrigin {
  const origin: SignUpOrigin = {}
  const redirectTo = source.get('redirectTo')
  const clientAlias = source.get('clientAlias')
  const invitationId = source.get('invitationId')
  if (redirectTo) {
    origin.redirectTo = redirectTo
  }
  if (clientAlias) {
    origin.clientAlias = clientAlias
  }
  if (invitationId) {
    origin.invitationId = invitationId
  }
  return origin
}

/**
 * A sign-up that started from an agency or administrator invitation
 * (SCR-INV-04 sends `redirectTo=/organisation-invitations/<id>`). The invitee
 * has no marketplace subscription to show, and the platform checks the
 * invitation against their address when they open it, so the subscribe gate
 * is not for them. Only a same-origin path under that prefix counts.
 */
export function isInvitationReturn(redirectTo: string | null): boolean {
  return Boolean(redirectTo?.startsWith('/organisation-invitations/'))
}

/**
 * An emailed set-password link (`/sign-up?email=…&setPasswordToken=…`): move
 * the token into sessionStorage and report the origin to carry on with, or
 * null when the address carries no token. The caller must then replace the
 * address-bar URL at once so the token leaves the history.
 *
 * The address comes from the link itself and never from an earlier session,
 * which could belong to someone else's token.
 */
export function adoptSetPasswordLink(source: {
  get: (key: string) => string | null
}): SignUpOrigin | null {
  const token = source.get(SET_PASSWORD_LINK_TOKEN_PARAM)
  if (!token) {
    return null
  }
  const origin = pickOrigin(source)
  signUpSession.clearPending()
  signUpSession.writeSetPassword({
    email: source.get('email') || null,
    token,
    ...origin,
  })
  return origin
}

/** The query string that carries an origin between sign-up pages. */
export function originQuery(origin: SignUpOrigin): string {
  const params = new URLSearchParams()
  if (origin.redirectTo) {
    params.set('redirectTo', origin.redirectTo)
  }
  if (origin.clientAlias) {
    params.set('clientAlias', origin.clientAlias)
  }
  if (origin.invitationId) {
    params.set('invitationId', origin.invitationId)
  }
  const query = params.toString()
  return query ? `?${query}` : ''
}

/**
 * Back to the sign-up form. An invitee's address is carried too: the
 * invitation check on /sign-up only runs with both the invitation and the
 * address, and without it an invitee is sent to the subscribe page.
 */
export function signUpHref(
  origin: SignUpOrigin,
  email: string | null | undefined,
): string {
  const query = originQuery(origin)
  if (!origin.invitationId || !email) {
    return `/sign-up${query}`
  }
  const params = new URLSearchParams(query)
  params.set('email', email)
  return `/sign-up?${params.toString()}`
}

/** Where to go once the account exists — the same targets as before Flow 1. */
export function signInAfterSignUp(
  email: string | null,
  origin: SignUpOrigin,
): string {
  const params = new URLSearchParams()
  params.set('fidoFlag', 'false')
  params.set('method', 'password')
  if (origin.invitationId) {
    params.set('redirectTo', '/invitations')
  } else if (origin.redirectTo && origin.clientAlias) {
    params.set('signup', 'true')
    params.set('redirectTo', origin.redirectTo)
    params.set('clientAlias', origin.clientAlias)
  } else if (origin.redirectTo) {
    // e.g. back to an agency or admin invitation (FLOW-ONB-02 A1). The
    // session manager follows only same-origin paths (safeInternalRedirect).
    params.set('redirectTo', origin.redirectTo)
  }
  return withEmail(`/sign-in?${params.toString()}`, email ?? '')
}

/** For an address that already has an account: sign in, and go on from there. */
export function signInForExistingAccount(
  email: string,
  origin: SignUpOrigin,
): string {
  const params = new URLSearchParams()
  if (origin.redirectTo && origin.clientAlias) {
    params.set('redirectTo', origin.redirectTo)
    params.set('clientAlias', origin.clientAlias)
  } else if (origin.invitationId) {
    params.set('redirectTo', '/invitations')
  } else if (origin.redirectTo) {
    // e.g. back to an agency or admin invitation (FLOW-ONB-02 A1).
    params.set('redirectTo', origin.redirectTo)
  }
  const query = params.toString()
  return withEmail(query ? `/sign-in?${query}` : '/sign-in', email)
}
