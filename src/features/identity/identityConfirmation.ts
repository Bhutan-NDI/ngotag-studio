/**
 * "Confirm your identity", SCR-ONB-06 in UX-EW-01 v0.26 (ADR-001 Decision 5 and
 * Transparency, UXD-61, UXD-62): the rules the screen follows, kept free of
 * React so they can be unit tested.
 *
 * The account is tied to one citizen with one NDI wallet scan, shown on the NDI
 * Hosted Verification page (id.bhutanndi.com, HVP-DL DL-015). Studio explains
 * what is kept, sends the person to the hosted page, and shows the result when
 * they come back. The platform keeps the verified name and a protected
 * reference (the anchor) to the citizenship ID; neither the CID nor the anchor
 * ever reaches this app, so nothing here can show them.
 *
 * API CONTRACT: PROPOSED, NOT YET BUILT (FLOW-ONB-02 v0.9 §7.2)
 *
 *   start    POST /users/identity-confirmation { redirectUri }
 *            → { requestId, hostedPageUrl }
 *   complete POST /users/identity-confirmation/complete { responseCode }
 *            → { verifiedName }, or an error code below
 *   status   GET  /users/identity-confirmation/status
 *            → { completed, verifiedName? } for the person's latest request
 *   cancel   POST /users/identity-confirmation/cancel
 *
 * The routes and body shapes are the proposal to agree with the platform team;
 * everything the screen depends on is in this file and
 * `@/app/api/identityConfirmation`, so a different shape is a change in those
 * two places only.
 */

/** Refusal from an action that needs a confirmed identity (#157, FLOW-ONB-02 E15). */
export const IDENTITY_NOT_CONFIRMED_ERROR =
  'INVITATION_E15_IDENTITY_NOT_CONFIRMED'

/** Error codes the identity confirmation endpoints answer with (#156; the last two proposed). */
export const IDENTITY_ERROR_CODES = {
  alreadyConfirmed: 'ACCOUNT_ALREADY_CONFIRMED',
  inUse: 'IDENTITY_IN_USE_BY_ANOTHER_ACCOUNT',
  unavailable: 'IDENTITY_SERVICE_UNAVAILABLE',
  /** ADR-001 items 8 and 11: wrong issuer, challenge mismatch or reuse, another session, no valid CID. */
  notAccepted: 'IDENTITY_ANSWER_NOT_ACCEPTED',
  /** The answer was a passport or a work permit. */
  notCitizenshipId: 'IDENTITY_NOT_CITIZENSHIP_ID',
} as const

export const CONFIRM_IDENTITY_PATH = '/profile/confirm-identity'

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

/** A started confirmation: the hosted page to send the person to. */
export interface IdentityConfirmationStart {
  requestId: string
  /** The NDI Hosted Verification page for this request (id.bhutanndi.com/v/…). */
  hostedPageUrl: string
}

/** A completed exchange: the name as it is on the citizenship ID. */
export interface IdentityConfirmationCompleted {
  verifiedName?: string
}

/** Whether the person's latest confirmation completed, whatever the return said (DL-019). */
export interface IdentityConfirmationStatus {
  completed: boolean
  verifiedName?: string
}

/** Every state of SCR-ONB-06 that Studio shows, plus the two a direct visit can land on. */
export type ConfirmIdentityState =
  /** Default: why, the privacy sentence, "Confirm with my NDI wallet". */
  | 'default'
  /** The request is being created; next is the hosted page. */
  | 'starting'
  /** Back from the hosted page; the platform is checking. */
  | 'checking'
  | 'success'
  | 'declined'
  | 'timed_out'
  | 'cancelled'
  /** The platform refused the answer; the reason is never shown. */
  | 'not_accepted'
  /** The answer was a passport or a work permit. */
  | 'not_citizenship_id'
  | 'no_wallet'
  /** The identity is already anchored to another account. */
  | 'already_used'
  /** The request could not be created. */
  | 'offline'
  /** NDI's verification service cannot be reached, or the return said it failed. */
  | 'service_unavailable'
  /** A direct visit by an account that is already anchored (SCR-ONB-06 Disabled). */
  | 'already_confirmed'
  /** A direct visit by a role account, such as the NDI root account (ADR-001 Decision 6). */
  | 'role_account'

/**
 * The state for the `error` the hosted page returned with, once the platform
 * has said the confirmation did not complete. Only a hint (HVP-DL DL-019):
 * anyone can craft it, so it never decides success, and an unknown reason is
 * service unavailable.
 */
export function stateFromReturnHint(
  error: string | null | undefined,
): ConfirmIdentityState {
  switch (error) {
    case 'declined':
      return 'declined'
    case 'expired':
      return 'timed_out'
    case 'cancelled':
      return 'cancelled'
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
  switch (errorCode) {
    case IDENTITY_ERROR_CODES.inUse:
      return 'already_used'
    case IDENTITY_ERROR_CODES.alreadyConfirmed:
      return 'already_confirmed'
    case IDENTITY_ERROR_CODES.notAccepted:
      return 'not_accepted'
    case IDENTITY_ERROR_CODES.notCitizenshipId:
      return 'not_citizenship_id'
    default:
      return statusCode === undefined ? 'offline' : 'service_unavailable'
  }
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

/**
 * Where the person was when they left for the hosted page, kept in this tab's
 * sessionStorage so the return can name the action and go back to it. The
 * hosted page comes back to a fixed, allowlisted address, so this cannot ride
 * on it. Checked again when read.
 */
export interface IdentityConfirmationTrip {
  requestId: string
  returnTo?: string
  action?: BlockedAction
}

export const TRIP_STORAGE_KEY = 'ndi.identityConfirmation.trip'

/** The trip as stored, or undefined if absent or unreadable. Never trusts what it reads. */
export function parseTrip(
  raw: string | null | undefined,
): IdentityConfirmationTrip | undefined {
  if (!raw) {
    return undefined
  }
  try {
    const value = JSON.parse(raw) as Record<string, unknown>
    if (typeof value?.requestId !== 'string') {
      return undefined
    }
    return {
      requestId: value.requestId,
      returnTo: safeReturnTo(
        typeof value.returnTo === 'string' ? value.returnTo : undefined,
      ),
      action: parseBlockedAction(
        typeof value.action === 'string' ? value.action : undefined,
      ),
    }
  } catch {
    return undefined
  }
}
