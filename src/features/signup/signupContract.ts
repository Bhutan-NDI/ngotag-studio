/**
 * The sign-up API contract, as far as the screens depend on it.
 *
 * FLOW-ONB-01 S7 (first release) adds a single-use set-password token: the
 * platform issues it when the verification link is opened, POST /auth/signup
 * requires it, and a person whose token has expired can ask for a new link.
 * That backend work is Asana "Part 2 — SECURITY: Require proof of email
 * verification when creating an account".
 *
 * ASSUMED until that task publishes its contract: the field names, the route
 * for a new link, and the error codes below. They are kept in this one file
 * so agreeing the real contract is a change here and nowhere else.
 *
 * Compatibility: until the backend issues a token, GET /auth/verify returns
 * none and the screens fall back to today's behaviour (POST /auth/signup with
 * the email alone), so this can merge before the backend change does.
 */

/** ASSUMED — where GET /auth/verify returns the set-password token (in `data`). */
export const SET_PASSWORD_TOKEN_FIELD = 'setPasswordToken'

/** ASSUMED — the request field POST /auth/signup and the new-link route take. */
export const SET_PASSWORD_TOKEN_REQUEST_FIELD = 'setPasswordToken'

/** ASSUMED — "Request a new set-password link" (FLOW-ONB-01 §7.2, name set in the build). */
export const REQUEST_SET_PASSWORD_LINK_ROUTE = '/auth/set-password-link'

/** ASSUMED — the query parameter carrying the token on an emailed set-password link. */
export const SET_PASSWORD_LINK_TOKEN_PARAM = 'token'

/** ASSUMED error codes, read from the response body's `error` or `code`. */
export const SIGNUP_ERROR_CODES = {
  /** ONB-01/E9 — expired or already used: a new link can be sent. */
  tokenExpired: ['SET_PASSWORD_TOKEN_EXPIRED', 'SET_PASSWORD_TOKEN_USED'],
  /** ONB-01/E9 — missing or unrecognised: there is no address to send to. */
  tokenInvalid: ['SET_PASSWORD_TOKEN_INVALID', 'SET_PASSWORD_TOKEN_MISSING'],
  /** ONB-01/E8 — the platform refused the password itself. */
  passwordPolicy: ['PASSWORD_POLICY'],
  /** ONB-01/E3 — the verification link has already been used. */
  verificationLinkUsed: ['VERIFICATION_LINK_USED', 'EMAIL_ALREADY_VERIFIED'],
} as const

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

const hasCode = (failure: ApiFailure, codes: readonly string[]): boolean =>
  failure.kind === 'http' && failure.codes.some((code) => codes.includes(code))

/** SCR-ONB-03 — what a failed GET /auth/verify means for the person. */
export type VerifyOutcome = 'used' | 'invalid' | 'offline'

export function classifyVerifyFailure(failure: ApiFailure): VerifyOutcome {
  if (failure.kind === 'network') {
    return 'offline'
  }
  if (
    hasCode(failure, SIGNUP_ERROR_CODES.verificationLinkUsed) ||
    failure.statusCode === 409
  ) {
    return 'used'
  }
  // UX-EW-01 §3.4: unknown and expired render identically. Expiry is
  // deferred from the first release, so both read as "isn't valid".
  return 'invalid'
}

/** SCR-ONB-04 — what a failed POST /auth/signup means for the person. */
export type SignUpOutcome =
  | 'tokenExpired'
  | 'tokenInvalid'
  | 'passwordPolicy'
  | 'unavailable'
  | 'offline'
  | 'failed'

export function classifySignUpFailure(failure: ApiFailure): SignUpOutcome {
  if (failure.kind === 'network') {
    return 'offline'
  }
  if (hasCode(failure, SIGNUP_ERROR_CODES.tokenExpired)) {
    return 'tokenExpired'
  }
  if (hasCode(failure, SIGNUP_ERROR_CODES.tokenInvalid)) {
    return 'tokenInvalid'
  }
  if (hasCode(failure, SIGNUP_ERROR_CODES.passwordPolicy)) {
    return 'passwordPolicy'
  }
  // ONB-01/E5 — Keycloak or the platform could not finish; retrying is safe
  // because the token is consumed only once the account exists (step 7).
  if (failure.statusCode >= 500) {
    return 'unavailable'
  }
  return 'failed'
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
