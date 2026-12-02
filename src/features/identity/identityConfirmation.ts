/**
 * "Confirm your identity", SCR-ONB-06 in UX-EW-01 v0.25 (ADR-001 Decision 5 and
 * Transparency, UXD-61): the rules the screen follows, kept free of React so
 * they can be unit tested.
 *
 * The account is tied to one citizen with one NDI wallet scan. The platform
 * keeps the verified name and a protected reference (the anchor) to the
 * citizenship ID; neither the CID nor the anchor ever reaches this app, so
 * nothing here can show them.
 *
 * API CONTRACT: PROPOSED, NOT YET BUILT
 *
 * ngotag-platform#156 stores the anchor but does not yet expose the endpoint
 * that sends the proof request. Until it lands, the routes and the status
 * values below are the proposal to agree with the platform team; everything
 * the screen depends on is in this file and `@/app/api/identityConfirmation`,
 * so a different shape is a change in those two places only. The error codes
 * are the platform's own (#156, #157).
 */

/** Refusal from an action that needs a confirmed identity (#157, FLOW-ONB-02 E15). */
export const IDENTITY_NOT_CONFIRMED_ERROR =
  'INVITATION_E15_IDENTITY_NOT_CONFIRMED'

/** Error codes the identity confirmation endpoints answer with (#156). */
export const IDENTITY_ERROR_CODES = {
  alreadyConfirmed: 'ACCOUNT_ALREADY_CONFIRMED',
  inUse: 'IDENTITY_IN_USE_BY_ANOTHER_ACCOUNT',
  unavailable: 'IDENTITY_SERVICE_UNAVAILABLE',
} as const

export const CONFIRM_IDENTITY_PATH = '/profile/confirm-identity'

/** How often the screen asks for the result while the person is in the wallet. */
export const STATUS_POLL_MS = 3000

/** "Returns to the blocked action by itself after a short pause" (SCR-ONB-06 Success). */
export const RETURN_AFTER_SUCCESS_MS = 2500

/**
 * The action that sent the person here, which decides the "To …, first confirm
 * your identity." line and the safety line (SCR-ONB-06 Content). Today these
 * are FLOW-ONB-02 E15's; the accreditation and designation entries arrive with
 * the FLOW-ACC-01, FLOW-ORG-02 and UX-EW-02 updates and are added here then.
 */
export type BlockedAction =
  /** A Platform Admin issuing an agency or admin invitation. */
  | 'invite'
  /** A Platform Admin approving one. */
  | 'approve-invitation'
  /** An invitee accepting one. */
  | 'accept-invitation'

const BLOCKED_ACTIONS: ReadonlySet<string> = new Set<BlockedAction>([
  'invite',
  'approve-invitation',
  'accept-invitation',
])

/** The `action` query value, if it is one this screen knows. */
export function parseBlockedAction(
  value: string | null | undefined,
): BlockedAction | undefined {
  return value && BLOCKED_ACTIONS.has(value)
    ? (value as BlockedAction)
    : undefined
}

/** A started confirmation: what the QR code or the deep link opens, and until when. */
export interface IdentityConfirmationRequest {
  requestId: string
  /** What the QR code encodes. */
  proofRequestURL: string
  /** Opens the NDI wallet app on the same device. */
  deepLinkURL?: string
  /** ISO 8601: when the wallet stops accepting the request (5 minutes, SCR-ONB-06). */
  expiresAt: string
}

/** Where a started confirmation stands, as the platform reports it. */
export type IdentityConfirmationStatus =
  /** Sent; not yet scanned. */
  | 'pending'
  /** The request has reached the wallet. */
  | 'scanned'
  /** The answer arrived and is being checked. */
  | 'checking'
  | 'confirmed'
  | 'declined'
  | 'expired'
  | 'identity_in_use'

export interface IdentityConfirmationResult {
  status: IdentityConfirmationStatus
  /** Only once confirmed: the name as it is on the citizen ID. */
  verifiedName?: string
}

/** Every state of SCR-ONB-06, plus the two a direct visit can land on. */
export type ConfirmIdentityState =
  /** Default: why, the privacy sentence, "Confirm with my NDI wallet". */
  | 'default'
  /** Waiting to be scanned: the QR code or deep link. */
  | 'waiting_scan'
  /** Waiting for your answer: the request has reached the wallet. */
  | 'waiting_answer'
  /** Checking: the answer has arrived. */
  | 'checking'
  | 'success'
  | 'declined'
  | 'timed_out'
  | 'no_wallet'
  /** The identity is already anchored to another account. */
  | 'already_used'
  /** The request could not be sent. */
  | 'offline'
  /** NDI's verification service cannot be reached. */
  | 'service_unavailable'
  /** A direct visit by an account that is already anchored (SCR-ONB-06 Disabled). */
  | 'already_confirmed'
  /** A direct visit by a role account, such as the NDI root account (ADR-001 Decision 6). */
  | 'role_account'

const IN_FLIGHT: ReadonlySet<ConfirmIdentityState> =
  new Set<ConfirmIdentityState>(['waiting_scan', 'waiting_answer', 'checking'])

/** True while a request is open and the screen should keep asking about it. */
export function isInFlight(state: ConfirmIdentityState): boolean {
  return IN_FLIGHT.has(state)
}

/** A deadline that cannot be read is treated as passed, so the screen never waits forever. */
export function isPastDeadline(expiresAt: string, now: number): boolean {
  const deadline = Date.parse(expiresAt)
  return Number.isNaN(deadline) || now >= deadline
}

/**
 * The screen state for a reported status. A request still open past its
 * deadline is timed out even if the platform has not said so yet: the wallet
 * no longer accepts it. Checking is not timed out: the answer has arrived.
 */
export function stateFromStatus(
  status: IdentityConfirmationStatus,
  expiresAt: string,
  now: number,
): ConfirmIdentityState {
  switch (status) {
    case 'confirmed':
      return 'success'
    case 'declined':
      return 'declined'
    case 'expired':
      return 'timed_out'
    case 'identity_in_use':
      return 'already_used'
    case 'checking':
      return 'checking'
    case 'scanned':
      return isPastDeadline(expiresAt, now) ? 'timed_out' : 'waiting_answer'
    case 'pending':
      return isPastDeadline(expiresAt, now) ? 'timed_out' : 'waiting_scan'
    default:
      return 'service_unavailable'
  }
}

/**
 * The screen state for a failed call. No HTTP status means the request never
 * reached the platform (Offline); a known code says what the platform decided.
 */
export function stateFromError(error: unknown): ConfirmIdentityState {
  const { statusCode, errorCode } = (error ?? {}) as {
    statusCode?: number
    errorCode?: string
  }
  if (errorCode === IDENTITY_ERROR_CODES.inUse) {
    return 'already_used'
  }
  if (errorCode === IDENTITY_ERROR_CODES.alreadyConfirmed) {
    return 'already_confirmed'
  }
  if (statusCode === undefined) {
    return 'offline'
  }
  return 'service_unavailable'
}

/**
 * A failed status check that should simply be tried again on the next tick:
 * the request never arrived (offline), or too many reads this minute (429,
 * e.g. several tabs). Neither says anything about the request itself.
 */
export function isTransientPollError(error: unknown): boolean {
  const { statusCode } = (error ?? {}) as { statusCode?: number }
  return statusCode === undefined || statusCode === 429
}

/**
 * The flags GET /users/profile returns for choosing screens (ngotag-platform#157).
 * Read here, not added to the shared profile type, so other screens' changes to
 * that type don't collide with this one.
 */
export interface IdentityProfileFlags {
  isIdentityConfirmed?: boolean
  isRootAccount?: boolean
  isPlatformAdmin?: boolean
}

/** Where the screen starts for this account, before any request is sent. */
export function initialStateFor(
  flags: IdentityProfileFlags | null | undefined,
): ConfirmIdentityState {
  if (flags?.isRootAccount) {
    return 'role_account'
  }
  if (flags?.isIdentityConfirmed) {
    return 'already_confirmed'
  }
  return 'default'
}

/**
 * Whether account settings offers the entry: only to a personal account that is
 * not yet anchored (SCR-ONB-06 Permissions and Disabled).
 */
export function showsSettingsEntry(
  flags: IdentityProfileFlags | null | undefined,
): boolean {
  return (
    Boolean(flags) &&
    !flags?.isRootAccount &&
    flags?.isIdentityConfirmed === false
  )
}

/**
 * True when an action was refused because the account has not confirmed its
 * identity (E15). The platform's exception filter puts the code in `error`,
 * which the API helpers expose as `errorCode`.
 */
export function isIdentityNotConfirmedError(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false
  }
  const { errorCode, code } = error as { errorCode?: unknown; code?: unknown }
  return (
    errorCode === IDENTITY_NOT_CONFIRMED_ERROR ||
    code === IDENTITY_NOT_CONFIRMED_ERROR
  )
}

const RETURN_BASE = 'http://studio.invalid'

function hasControlCharacter(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index)
    if (code < 32 || code === 127) {
      return true
    }
  }
  return false
}

/**
 * Only a path inside Studio is followed after confirming, so a crafted link
 * cannot send the person to another site. Control characters are refused
 * outright: the URL parser drops tabs and newlines, so "/\t/evil.example"
 * would otherwise become "//evil.example". What is left is parsed against a
 * placeholder origin, and kept only if it stays on it.
 */
export function safeReturnTo(
  value: string | null | undefined,
): string | undefined {
  if (
    !value ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\') ||
    hasControlCharacter(value)
  ) {
    return undefined
  }
  try {
    const url = new URL(value, RETURN_BASE)
    if (url.origin !== RETURN_BASE) {
      return undefined
    }
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return undefined
  }
}

/**
 * The blocked action a request refused with E15 was attempting, from its
 * method and address, so the screen can name it (SCR-ONB-06 Body from a
 * blocked action) and show the matching safety line. These are the routes the
 * platform checks P9 on (organisation invitations); anything else is unknown
 * and the screen shows its account-settings version.
 */
export function blockedActionFromRequest(
  method: string | undefined,
  url: string | undefined,
): BlockedAction | undefined {
  if (!url || method?.toUpperCase() !== 'POST') {
    return undefined
  }
  let path = ''
  try {
    path = new URL(url, RETURN_BASE).pathname
  } catch {
    return undefined
  }
  const trimmed = path.replace(/\/+$/, '')
  if (trimmed.endsWith('/platform/organisation-invitations')) {
    return 'invite'
  }
  if (/\/platform\/organisation-invitations\/[^/]+\/[^/]+$/.test(trimmed)) {
    return 'approve-invitation'
  }
  if (/\/users\/organisation-invitations\/[^/]+$/.test(trimmed)) {
    return 'accept-invitation'
  }
  return undefined
}

/**
 * The link to SCR-ONB-06 from a blocked action (FLOW-ONB-02 E15): the screen
 * names the action and, on success, returns to `returnTo` with it ready to retry.
 */
export function confirmIdentityHref(
  returnTo?: string,
  action?: BlockedAction,
): string {
  const params = new URLSearchParams()
  const back = safeReturnTo(returnTo)
  if (back) {
    params.set('returnTo', back)
  }
  if (action) {
    params.set('action', action)
  }
  const query = params.toString()
  return query ? `${CONFIRM_IDENTITY_PATH}?${query}` : CONFIRM_IDENTITY_PATH
}

/** "4:05" for the time left on a request; never negative. */
export function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds))
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`
}
