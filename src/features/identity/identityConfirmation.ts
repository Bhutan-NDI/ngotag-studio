/**
 * "Confirm your identity" (ADR-001 Decision 5, FLOW-ONB-02 P9): the rules the
 * screen follows, kept free of React so they can be unit tested.
 *
 * The account is tied to one citizen with one Bhutan NDI Wallet scan. The
 * platform keeps the verified name and a protected reference (the anchor) to
 * the citizenship ID; neither the CID nor the anchor ever reaches this app, so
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

/** A started confirmation: what the QR code and the button open, and until when. */
export interface IdentityConfirmationRequest {
  requestId: string
  /** What the QR code encodes. */
  proofRequestURL: string
  /** "Open Bhutan NDI Wallet" on a phone. */
  deepLinkURL?: string
  /** ISO 8601: when the wallet stops accepting the request. */
  expiresAt: string
}

/** Where a started confirmation stands, as the platform reports it. */
export type IdentityConfirmationStatus =
  | 'pending'
  | 'scanned'
  | 'confirmed'
  | 'declined'
  | 'expired'
  | 'identity_in_use'

export interface IdentityConfirmationResult {
  status: IdentityConfirmationStatus
  /** Only once confirmed: the name as it is on the citizen ID. */
  verifiedName?: string
}

/** Every state the screen can be in (the task's six, plus the ones around them). */
export type ConfirmIdentityState =
  /** What is asked and what is kept, before anything is sent. */
  | 'intro'
  /** The QR code or button is shown; nothing scanned yet. */
  | 'waiting'
  /** The wallet has the request; the person is deciding. */
  | 'scanned'
  | 'approved'
  | 'declined'
  | 'timed_out'
  | 'no_wallet'
  /** The citizen is already tied to a different account. */
  | 'in_use'
  /** This account was confirmed before. */
  | 'already_confirmed'
  /** The platform could not take the request; nothing was sent or kept. */
  | 'unavailable'
  /** NDI's shared root account: a role account, never tied to a person (FLOW-ONB-02 P6). */
  | 'role_account'

const TERMINAL: ReadonlySet<ConfirmIdentityState> =
  new Set<ConfirmIdentityState>([
    'approved',
    'declined',
    'timed_out',
    'in_use',
    'already_confirmed',
    'unavailable',
    'role_account',
  ])

/** True once nothing more will happen without the person starting again. */
export function isTerminal(state: ConfirmIdentityState): boolean {
  return TERMINAL.has(state)
}

/** A deadline that cannot be read is treated as passed, so the screen never waits forever. */
export function isPastDeadline(expiresAt: string, now: number): boolean {
  const deadline = Date.parse(expiresAt)
  return Number.isNaN(deadline) || now >= deadline
}

/**
 * The screen state for a reported status. A request still pending past its
 * deadline is timed out even if the platform has not said so yet: the wallet
 * no longer accepts it.
 */
export function stateFromStatus(
  status: IdentityConfirmationStatus,
  expiresAt: string,
  now: number,
): ConfirmIdentityState {
  switch (status) {
    case 'confirmed':
      return 'approved'
    case 'declined':
      return 'declined'
    case 'expired':
      return 'timed_out'
    case 'identity_in_use':
      return 'in_use'
    case 'scanned':
    case 'pending':
      if (isPastDeadline(expiresAt, now)) {
        return 'timed_out'
      }
      return status === 'scanned' ? 'scanned' : 'waiting'
    default:
      return 'unavailable'
  }
}

/** The screen state for an error the endpoints answered with. */
export function stateFromErrorCode(
  code: string | undefined,
): ConfirmIdentityState {
  switch (code) {
    case IDENTITY_ERROR_CODES.alreadyConfirmed:
      return 'already_confirmed'
    case IDENTITY_ERROR_CODES.inUse:
      return 'in_use'
    default:
      return 'unavailable'
  }
}

/** Whole seconds left before the request expires, never negative. */
export function secondsLeft(expiresAt: string, now: number): number {
  const deadline = Date.parse(expiresAt)
  if (Number.isNaN(deadline)) {
    return 0
  }
  return Math.max(0, Math.ceil((deadline - now) / 1000))
}

/** "4:05" for the time left on the request. */
export function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds))
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`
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

/**
 * Only a path inside Studio is followed after confirming, so a crafted link
 * cannot send the person to another site.
 */
export function safeReturnTo(
  value: string | null | undefined,
): string | undefined {
  if (
    !value ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\')
  ) {
    return undefined
  }
  return value
}

/**
 * The flags GET /users/profile returns for choosing screens (ngotag-platform#157).
 * Read here, not added to the shared profile type, so other screens' changes to
 * that type don't collide with this one.
 */
export interface IdentityProfileFlags {
  isIdentityConfirmed?: boolean
  isRootAccount?: boolean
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
  return 'intro'
}

/**
 * The link to "Confirm your identity", coming back to `returnTo` once it is done.
 * Screens refused with E15 (e.g. the agency and admin invitation screens) link here.
 */
export function confirmIdentityHref(returnTo?: string): string {
  const back = safeReturnTo(returnTo)
  return back
    ? `${CONFIRM_IDENTITY_PATH}?returnTo=${encodeURIComponent(back)}`
    : CONFIRM_IDENTITY_PATH
}
