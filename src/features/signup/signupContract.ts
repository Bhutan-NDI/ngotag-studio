/**
 * The sign-up API contract, as far as the screens depend on it.
 *
 * FLOW-ONB-01 S7 (first release) adds a single-use set-password token: the
 * platform issues it when the verification link is opened, POST /auth/signup
 * requires it, and a person whose token has expired can ask for a new link.
 * The contract is ngotag-platform PR #158 (Asana "Part 2 — SECURITY: Require
 * proof of email verification when creating an account"), as sent by Badal on
 * 2 Dec:
 *
 * - GET /auth/verify returns `data.setPasswordToken` (single-use, 30 minutes);
 *   an address that is already verified answers 409.
 * - POST /auth/signup takes `setPasswordToken`. 410 = expired (offer a new
 *   link); 400 "This link isn't valid. Start again." = missing, wrong, used or
 *   another address's token.
 * - POST /auth/set-password-link takes `{ setPasswordToken }`; 400 = unknown or
 *   already used.
 * - Errors are `{ statusCode, message }` with no error code, so the screens
 *   key on the status code (and, for a 400 on sign-up, the message).
 * - The emailed link is `/sign-up?email=…&setPasswordToken=…`, plus
 *   `redirectTo`, `clientAlias` and `invitationId` when they apply.
 *
 * Compatibility: until the backend issues a token, GET /auth/verify returns
 * none and the screens fall back to today's behaviour (POST /auth/signup with
 * the email alone), so this can merge before the backend change does.
 */

/** Where GET /auth/verify returns the set-password token (in `data`). */
export const SET_PASSWORD_TOKEN_FIELD = 'setPasswordToken'

/** The request field POST /auth/signup and the new-link route take. */
export const SET_PASSWORD_TOKEN_REQUEST_FIELD = 'setPasswordToken'

/** "Request a new set-password link" (FLOW-ONB-01 §7.2). */
export const REQUEST_SET_PASSWORD_LINK_ROUTE = '/auth/set-password-link'

/** The query parameter carrying the token on an emailed set-password link. */
export const SET_PASSWORD_LINK_TOKEN_PARAM = 'setPasswordToken'

/** The platform's wording for a token it will not accept (400 on sign-up). */
const TOKEN_NOT_VALID_MESSAGE = /isn.t valid|start again/i

/** The platform's wording when a link went to the address a moment ago (409). */
const LINK_ALREADY_SENT_MESSAGE = /already been sent/i

/** A failed request, as the screens need to see it. */
export type ApiFailure =
  | { kind: 'network' }
  | {
      kind: 'http'
      statusCode: number
      /**
       * The body's `error` and `code` fields. The platform's exception filter
       * puts domain codes in `error`; a plain Nest exception puts the HTTP
       * status text there instead, so both are kept and either may match.
       */
      codes: string[]
      message?: string
    }

/** A request the platform could not take right now: retrying is safe. */
const isTemporary = (statusCode: number): boolean =>
  statusCode === 429 || statusCode >= 500

/** SCR-ONB-03 — what a failed GET /auth/verify means for the person. */
export type VerifyOutcome = 'used' | 'invalid' | 'offline'

export function classifyVerifyFailure(failure: ApiFailure): VerifyOutcome {
  if (failure.kind === 'network') {
    return 'offline'
  }
  if (failure.statusCode === 409) {
    return 'used'
  }
  // SCR-ONB-03 Offline/degraded: a platform that is down or busy has not used
  // the link up, so the person can try again.
  if (isTemporary(failure.statusCode)) {
    return 'offline'
  }
  // UX-EW-01 §3.4: unknown and expired render identically. Expiry is
  // deferred from the first release, so both read as "isn't valid".
  return 'invalid'
}

/** SCR-ONB-04 — what a failed POST /auth/signup means for the person. */
export type SignUpOutcome =
  | 'tokenExpired'
  | 'tokenInvalid'
  | 'unavailable'
  | 'offline'
  | 'failed'

export function classifySignUpFailure(failure: ApiFailure): SignUpOutcome {
  if (failure.kind === 'network') {
    return 'offline'
  }
  // ONB-01/E9 — the token has expired: a new link can be sent.
  if (failure.statusCode === 410) {
    return 'tokenExpired'
  }
  // ONB-01/E9 — missing, wrong, used or another address's token. A 400 can
  // also be the platform refusing the password, so it is the message that
  // tells them apart.
  if (
    failure.statusCode === 400 &&
    TOKEN_NOT_VALID_MESSAGE.test(failure.message ?? '')
  ) {
    return 'tokenInvalid'
  }
  // ONB-01/E5 — Keycloak or the platform could not finish; retrying is safe
  // because the token is consumed only once the account exists (step 7).
  if (isTemporary(failure.statusCode)) {
    return 'unavailable'
  }
  return 'failed'
}

/**
 * Where a person goes whose address is verified but who has no password yet,
 * from the answer to POST /auth/verification-mail.
 *
 * - `checkEmail`: a set-password link is on its way, or was just sent.
 * - `password`: a platform that sends no such link: 409 "User already exists",
 *   or an answer without `setPasswordLinkSent`. The password page follows, as
 *   it did before.
 * - `failed`: anything else; the form shows the failure.
 */
export type VerifiedAddressStep = 'checkEmail' | 'password' | 'failed'

export function nextStepForVerifiedAddress(
  answer:
    | { ok: true; value: { setPasswordLinkSent: boolean } }
    | { ok: false; failure: ApiFailure },
): VerifiedAddressStep {
  if (answer.ok) {
    return answer.value.setPasswordLinkSent ? 'checkEmail' : 'password'
  }
  const { failure } = answer
  if (failure.kind === 'http' && failure.statusCode === 409) {
    return LINK_ALREADY_SENT_MESSAGE.test(failure.message ?? '')
      ? 'checkEmail'
      : 'password'
  }
  return 'failed'
}

/** What a failed POST /auth/set-password-link means for the person. */
export type NewLinkOutcome = 'invalid' | 'retry'

export function classifyNewLinkFailure(failure: ApiFailure): NewLinkOutcome {
  // 400: the token is unknown or already used, so there is nothing to send to.
  return failure.kind === 'http' && failure.statusCode === 400
    ? 'invalid'
    : 'retry'
}

/** Read the set-password token out of a successful GET /auth/verify body. */
export function readSetPasswordToken(body: unknown): string | null {
  if (typeof body !== 'object' || body === null) {
    return null
  }
  const { data } = body as { data?: unknown }
  if (typeof data !== 'object' || data === null) {
    return null
  }
  const token = (data as Record<string, unknown>)[SET_PASSWORD_TOKEN_FIELD]
  return typeof token === 'string' && token.length > 0 ? token : null
}

/** Turn whatever an API wrapper threw into an ApiFailure. */
export function toApiFailure(error: unknown): ApiFailure {
  const err = error as {
    statusCode?: number
    code?: string
    errorCode?: string
    message?: string
  }
  if (typeof err?.statusCode !== 'number') {
    return { kind: 'network' }
  }
  return {
    kind: 'http',
    statusCode: err.statusCode,
    codes: [err.errorCode, err.code].filter(
      (code): code is string => typeof code === 'string' && code.length > 0,
    ),
    message: err.message,
  }
}
