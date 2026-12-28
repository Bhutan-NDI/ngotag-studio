/**
 * "Confirm your identity", SCR-ONB-06 in UX-EW-01 v0.26 (ADR-001 Decision 5 and
 * Transparency, UXD-61): the rules the screen follows, kept free of React so
 * they can be unit tested.
 *
 * The account is tied to one citizen with one NDI wallet scan. The platform
 * keeps the verified name and a protected reference (the anchor) to the
 * citizenship ID; neither the CID nor the anchor ever reaches this app, so
 * nothing here can show them.
 *
 * THROUGH THE NDI HOSTED VERIFICATION PAGE (2 Dec 2026, DL-015)
 *
 * Studio no longer draws a QR code. Confirm asks the platform to start a
 * request as Bhutan NDI Studio, and sends the browser to the `hostedPageUrl`
 * it returns. The hosted page shows the QR code or deep link and the waiting
 * states, then sends the person back to CONFIRM_IDENTITY_RETURN_PATH with a
 * `response_code`, or with `error=<reason>`. Studio then asks the platform to
 * complete (exchange the code and anchor) or, for an error, for the status:
 * an `error` is a hint only (DL-019).
 *
 * API CONTRACT: FLOW-ONB-02 0.9 §7.2, AS BUILT IN ngotag-platform#161
 *
 * Start, complete, status and cancel; the routes are listed in
 * `@/app/api/identityConfirmation`. The status values and error codes are
 * #161's own.
 */

/** Refusal from an action that needs a confirmed identity (#157, FLOW-ONB-02 E15). */
export const IDENTITY_NOT_CONFIRMED_ERROR =
  'INVITATION_E15_IDENTITY_NOT_CONFIRMED'

/** Error codes the identity confirmation endpoints answer with (#161; #156's older names kept). */
export const IDENTITY_ERROR_CODES = {
  alreadyConfirmed: 'IDENTITY_ALREADY_CONFIRMED',
  alreadyConfirmedOld: 'ACCOUNT_ALREADY_CONFIRMED',
  alreadyUsed: 'IDENTITY_IN_USE_BY_ANOTHER_ACCOUNT',
  notFound: 'IDENTITY_CONFIRMATION_NOT_FOUND',
  roleAccount: 'IDENTITY_NOT_FOR_ROLE_ACCOUNT',
  tooMany: 'IDENTITY_TOO_MANY_REQUESTS',
  sessionRequired: 'IDENTITY_SESSION_REQUIRED',
  unavailable: 'IDENTITY_SERVICE_UNAVAILABLE',
} as const

export const CONFIRM_IDENTITY_PATH = '/profile/confirm-identity'

/** Where the hosted page sends the person back: the redirectUri the platform registers for Studio. */
export const CONFIRM_IDENTITY_RETURN_PATH = '/profile/confirm-identity/return'

/** "Returns to the blocked action by itself after a short pause" (SCR-ONB-06 Success). */
export const RETURN_AFTER_SUCCESS_MS = 2500

/** While the platform is still checking an answer: how often, and how many times, to ask again. */
export const CHECKING_POLL_MS = 2000
export const CHECKING_POLL_LIMIT = 15

/**
 * The action that sent the person here, which decides the "To …, first confirm
 * your identity." line and the safety line (SCR-ONB-06 Content). Today these
 * are FLOW-ONB-02 E15's and FLOW-ORG-02 A2's; the accreditation entries arrive
 * with the FLOW-ACC-01 and UX-EW-02 updates and are added here then.
 */
export type BlockedAction =
  /** A Platform Admin issuing an agency or admin invitation. */
  | 'invite'
  /** A Platform Admin approving one. */
  | 'approve-invitation'
  /** An invitee accepting one. */
  | 'accept-invitation'
  /** An authority's owner accepting or declining a designation. */
  | 'decide-designation'
  /** An authority's owner turning NDI's access back on. */
  | 'restore-ndi-access'
  /** A Platform Admin proposing a designation, or deciding on one. */
  | 'manage-designation'
  /** A Platform Admin running a designation's activation checks. */
  | 'activate-designation'

const BLOCKED_ACTIONS: ReadonlySet<string> = new Set<BlockedAction>([
  'invite',
  'approve-invitation',
  'accept-invitation',
  'decide-designation',
  'restore-ndi-access',
  'manage-designation',
  'activate-designation',
])

/** The `action` query value, if it is one this screen knows. */
export function parseBlockedAction(
  value: string | null | undefined,
): BlockedAction | undefined {
  return value && BLOCKED_ACTIONS.has(value)
    ? (value as BlockedAction)
    : undefined
}

/** A started confirmation (§7.2 start): where to send the browser, and until when. */
export interface IdentityConfirmationStart {
  id: string
  /** The NDI Hosted Verification page for this request. */
  hostedPageUrl: string
  /** ISO 8601: when the wallet stops accepting the request (5 minutes). */
  expiresAt: string
}

/** How a confirmation stands, as the platform reports it (#161). */
export type IdentityConfirmationStatus =
  /** Sent; not yet answered (waiting to be scanned, or for the answer). */
  | 'WAITING'
  /** The answer arrived and is being checked. */
  | 'CHECKING'
  | 'CONFIRMED'
  | 'DECLINED'
  | 'TIMED_OUT'
  | 'ALREADY_USED'
  /** The ID shared is a passport or work permit; only a citizen can be anchored. */
  | 'NOT_CITIZENSHIP_ID'
  /** The answer could not be accepted. The reason is never given. */
  | 'FAILED'
  | 'CANCELLED'

export interface IdentityConfirmationResult {
  status: IdentityConfirmationStatus
  /** Only once confirmed: the name as it is on the citizen ID. */
  verifiedName?: string
}

/** What GET /status answers (#161). */
export interface IdentityConfirmationStatusView {
  identityConfirmed?: boolean
  verifiedName?: string
  latest?: { id?: string; status?: IdentityConfirmationStatus } | null
}

/**
 * How request `id` stands, from the account and the latest request started in
 * this session. Never consumes or changes it. A confirmed account is CONFIRMED
 * whatever the request says (DL-019); a newer request in this session means
 * this one was cancelled by it; none at all reads as not found.
 */
export function resultFromStatusView(
  id: string,
  view: IdentityConfirmationStatusView | undefined,
): IdentityConfirmationResult {
  if (view?.identityConfirmed) {
    return { status: 'CONFIRMED', verifiedName: view.verifiedName }
  }
  const latest = view?.latest
  if (!latest?.status) {
    throw Object.assign(new Error(IDENTITY_ERROR_CODES.notFound), {
      statusCode: 404,
      errorCode: IDENTITY_ERROR_CODES.notFound,
    })
  }
  return { status: latest.id === id ? latest.status : 'CANCELLED' }
}

/** Every state Studio shows. The QR code and waiting states are on the hosted page. */
export type ConfirmIdentityState =
  /** Default: why, the privacy sentence, "Confirm with my NDI wallet". */
  | 'default'
  /** The request is being created; next, the hosted page. */
  | 'starting'
  /** Back from the hosted page; the platform is checking the answer. */
  | 'checking'
  | 'success'
  | 'declined'
  | 'timed_out'
  | 'cancelled'
  /** The answer could not be accepted; never says why. */
  | 'not_accepted'
  /** A passport or work permit, not a citizen's ID. */
  | 'not_citizenship_id'
  /** The person chose "I don't have the NDI wallet app". */
  | 'no_wallet'
  /** The identity is already anchored to another account. */
  | 'already_used'
  /** The request could not be sent. */
  | 'offline'
  /** NDI's verification service cannot be reached. */
  | 'service_unavailable'
  /** Too many requests this hour (#161: more than 10). */
  | 'too_many'
  /** Back in Studio, but this browser holds no request to finish. */
  | 'lost'
  /** A direct visit by an account that is already anchored (SCR-ONB-06 Disabled). */
  | 'already_confirmed'
  /** A role account, such as the NDI root account (ADR-001 Decision 6). */
  | 'role_account'

/** The screen state for a reported status. WAITING is decided by the caller (see onReturn). */
export function stateFromStatus(
  status: IdentityConfirmationStatus,
): ConfirmIdentityState {
  switch (status) {
    case 'CONFIRMED':
      return 'success'
    case 'DECLINED':
      return 'declined'
    case 'TIMED_OUT':
      return 'timed_out'
    case 'CANCELLED':
      return 'cancelled'
    case 'ALREADY_USED':
      return 'already_used'
    case 'NOT_CITIZENSHIP_ID':
      return 'not_citizenship_id'
    case 'FAILED':
      return 'not_accepted'
    case 'CHECKING':
    case 'WAITING':
      return 'checking'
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
    case IDENTITY_ERROR_CODES.alreadyUsed:
      return 'already_used'
    case IDENTITY_ERROR_CODES.alreadyConfirmed:
    case IDENTITY_ERROR_CODES.alreadyConfirmedOld:
      return 'already_confirmed'
    case IDENTITY_ERROR_CODES.roleAccount:
      return 'role_account'
    case IDENTITY_ERROR_CODES.tooMany:
      return 'too_many'
    /* The answer belongs to another sign-in (#161 binds it to the session): start again here. */
    case IDENTITY_ERROR_CODES.sessionRequired:
    case IDENTITY_ERROR_CODES.notFound:
      return 'lost'
    default:
      break
  }
  if (statusCode === undefined) {
    return 'offline'
  }
  if (statusCode === 404 || statusCode === 410) {
    return 'lost'
  }
  if (statusCode === 429) {
    return 'too_many'
  }
  return 'service_unavailable'
}

/**
 * The state for an `error=` the hosted page returned with, once the platform
 * has said the confirmation did not complete. #161's status does not ask NDI,
 * so the request then still reads WAITING and is cancelled first. The hosted
 * page returns `expired`, `declined`, `cancelled`, `failed` or `unavailable`
 * (HVP-DL DL-019); SCR-ONB-06 shows `failed`, `unavailable`, an unknown reason
 * and none at all as service unavailable.
 */
export function stateFromErrorHint(
  hint: string | null | undefined,
): ConfirmIdentityState {
  switch (hint) {
    case 'expired':
      return 'timed_out'
    case 'declined':
      return 'declined'
    case 'cancelled':
      return 'cancelled'
    default:
      return 'service_unavailable'
  }
}

/**
 * What to do on the return from the hosted page (DL-019): with a
 * `response_code`, complete; otherwise ask for the status first, since the
 * `error` is a hint only and the confirmation may have completed already.
 */
export function returnStep(
  responseCode: string | null | undefined,
): 'complete' | 'status' {
  return responseCode ? 'complete' : 'status'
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
 * platform checks P9 on (organisation invitations, and an administrator's
 * designations); anything else is unknown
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
  if (/\/platform\/designations(\/[^/]+\/.+)?$/.test(trimmed)) {
    return 'manage-designation'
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
 * The hosted page's address, only if it is a web address: anything else (a
 * `javascript:` URL, say) is refused rather than followed. A path, as the
 * mock data gives, is kept.
 */
export function safeHostedPageUrl(
  value: string | null | undefined,
): string | undefined {
  if (!value || hasControlCharacter(value)) {
    return undefined
  }
  if (value.startsWith('/') && !value.startsWith('//')) {
    return safeReturnTo(value)
  }
  try {
    const { protocol } = new URL(value)
    return protocol === 'https:' || protocol === 'http:' ? value : undefined
  } catch {
    return undefined
  }
}

/** The `error` the hosted page returned with, if it looks like a reason: short, lowercase, no markup. */
export function parseErrorHint(
  value: string | null | undefined,
): string | undefined {
  return value && /^[a-z_]{1,32}$/.test(value) ? value : undefined
}

/**
 * What survives the trip to the hosted page and back, in this tab's session
 * storage: which request to finish, where to go back to, and the blocked
 * action. Nothing about the person is in it.
 */
export interface PendingConfirmation {
  id: string
  returnTo?: string
  action?: BlockedAction
  /** Mock data only: the scenario chosen with ?mock=. */
  mockScenario?: string
}

export const PENDING_STORAGE_KEY = 'ndi.confirmIdentity.pending'

/** Reads a stored PendingConfirmation, keeping only values this screen would accept itself. */
export function parsePendingConfirmation(
  raw: string | null | undefined,
): PendingConfirmation | null {
  if (!raw) {
    return null
  }
  try {
    const value = JSON.parse(raw) as Record<string, unknown>
    if (typeof value?.id !== 'string' || !value.id) {
      return null
    }
    return {
      id: value.id,
      returnTo: safeReturnTo(
        typeof value.returnTo === 'string' ? value.returnTo : undefined,
      ),
      action: parseBlockedAction(
        typeof value.action === 'string' ? value.action : undefined,
      ),
      mockScenario:
        typeof value.mockScenario === 'string' ? value.mockScenario : undefined,
    }
  } catch {
    return null
  }
}
