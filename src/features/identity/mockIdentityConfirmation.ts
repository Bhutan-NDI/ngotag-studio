import {
  CONFIRM_IDENTITY_PATH,
  IDENTITY_ERROR_CODES,
  type IdentityConfirmationCompleted,
  type IdentityConfirmationStart,
  type IdentityConfirmationStatus,
  type IdentityProfileFlags,
} from './identityConfirmation'

/**
 * MOCK DATA for "Confirm your identity" (SCR-ONB-06), until the platform adds
 * the start, complete, status and cancel endpoints (FLOW-ONB-02 v0.9 §7.2,
 * ngotag-platform#156) and the profile flags (#157). Nothing here calls the
 * platform or the hosted page, and the name is made up.
 *
 * Off unless NEXT_PUBLIC_IDENTITY_CONFIRMATION_MOCK is 'true' (set in
 * .env.sample for local development), so an environment that leaves it out
 * calls the platform. Remove this file, the mock-hosted route and the checks
 * for it once the endpoints exist.
 *
 * "Confirm with my NDI wallet" goes to a stand-in for the hosted page
 * (MOCK_HOSTED_PATH), whose buttons choose how the trip ends: approve, a
 * passport, an answer the platform refuses, an identity already in use,
 * approved but returned with error=failed (DL-019), declined, expired,
 * cancelled or failed.
 *
 * Add `?mock=<scenario>` to the Confirm your identity URL for the rest:
 *   admin              a Platform Admin (changes "who to ask")
 *   offline            the request can't be sent
 *   unavailable        NDI's verification service can't be reached
 *   already-confirmed  this account is already confirmed
 *   root               the root (role) account
 * Combine with `&action=accept-invitation` (or invite, approve-invitation) and
 * `&returnTo=/dashboard` to see the screen as reached from a blocked action.
 */
export const isIdentityConfirmationMocked =
  process.env.NEXT_PUBLIC_IDENTITY_CONFIRMATION_MOCK === 'true'

export const MOCK_HOSTED_PATH = `${CONFIRM_IDENTITY_PATH}/mock-hosted`

export type MockScenario =
  | 'approve'
  | 'admin'
  | 'offline'
  | 'unavailable'
  | 'already-confirmed'
  | 'root'

const SCENARIOS: ReadonlySet<MockScenario> = new Set<MockScenario>([
  'approve',
  'admin',
  'offline',
  'unavailable',
  'already-confirmed',
  'root',
])

/** How the stand-in for the hosted page ends the trip. */
export type MockHostedEnding =
  | 'approve'
  | 'passport'
  | 'refused'
  | 'in-use'
  | 'approved-but-failed'
  | 'declined'
  | 'expired'
  | 'cancelled'
  | 'failed'

const MOCK_LATENCY_MS = 600
const COMPLETED_KEY = 'ndi.identityConfirmation.mockCompleted'
const PLACEHOLDER_ORIGIN = 'http://studio.invalid'

export const MOCK_VERIFIED_NAME = 'Pema Choden'

/** The scenario from `?mock=` on the current page; 'approve' when absent or unknown. */
export function currentMockScenario(): MockScenario {
  if (typeof window === 'undefined') {
    return 'approve'
  }
  const value = new URLSearchParams(window.location.search).get('mock')
  return value && SCENARIOS.has(value as MockScenario)
    ? (value as MockScenario)
    : 'approve'
}

/** Profile flags for the scenario, in place of what GET /users/profile would return (#157). */
export function mockProfileFlags(
  scenario: MockScenario = currentMockScenario(),
): IdentityProfileFlags {
  return {
    isRootAccount: scenario === 'root',
    isPlatformAdmin: scenario === 'admin',
    isIdentityConfirmed: scenario === 'already-confirmed',
  }
}

const wait = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms))

/** Thrown the way the API helpers raise a platform error. */
function platformError(errorCode: string, statusCode: number): Error {
  return Object.assign(new Error(errorCode), { errorCode, statusCode })
}

/* A completed mock confirmation is remembered in this tab only, for the status check after a return. */
function readCompleted(): string | null {
  try {
    return window.sessionStorage.getItem(COMPLETED_KEY)
  } catch {
    return null
  }
}

function writeCompleted(requestId: string | null): void {
  try {
    if (requestId) {
      window.sessionStorage.setItem(COMPLETED_KEY, requestId)
    } else {
      window.sessionStorage.removeItem(COMPLETED_KEY)
    }
  } catch {
    /* Storage blocked: the status check then reports not completed. */
  }
}

export async function mockStartIdentityConfirmation(
  redirectUri: string,
): Promise<IdentityConfirmationStart> {
  await wait(MOCK_LATENCY_MS)
  const scenario = currentMockScenario()
  if (scenario === 'offline') {
    /* No status: the request never reached the platform, as the API helpers report it. */
    throw new Error('Please check your internet connectivity and try again')
  }
  if (scenario === 'unavailable') {
    throw platformError(IDENTITY_ERROR_CODES.unavailable, 503)
  }
  if (scenario === 'already-confirmed') {
    throw platformError(IDENTITY_ERROR_CODES.alreadyConfirmed, 409)
  }
  writeCompleted(null)
  const requestId = `mock-${Date.now().toString(36)}`
  const params = new URLSearchParams({ request: requestId, redirectUri })
  return {
    requestId,
    hostedPageUrl: `${MOCK_HOSTED_PATH}?${params.toString()}`,
  }
}

/**
 * The address the stand-in for the hosted page sends the person back to:
 * `response_code` for an answer, `error` for anything else, as the real one
 * does. "Approved but failed" records the confirmation as completed first, to
 * show that a returned error is only a hint (DL-019).
 */
export function mockReturnUrl(
  redirectUri: string,
  requestId: string,
  ending: MockHostedEnding,
): string {
  const url = new URL(redirectUri, PLACEHOLDER_ORIGIN)
  switch (ending) {
    case 'approve':
    case 'passport':
    case 'refused':
    case 'in-use':
      url.searchParams.set('response_code', `mock.${ending}.${requestId}`)
      break
    case 'approved-but-failed':
      writeCompleted(requestId)
      url.searchParams.set('error', 'failed')
      break
    default:
      url.searchParams.set('error', ending)
  }
  return url.origin === PLACEHOLDER_ORIGIN
    ? `${url.pathname}${url.search}`
    : url.toString()
}

export async function mockCompleteIdentityConfirmation(
  responseCode: string,
): Promise<IdentityConfirmationCompleted> {
  await wait(MOCK_LATENCY_MS)
  const [, ending, requestId] = responseCode.split('.')
  switch (ending) {
    case 'approve':
      writeCompleted(requestId || 'mock')
      return { verifiedName: MOCK_VERIFIED_NAME }
    case 'passport':
      throw platformError(IDENTITY_ERROR_CODES.notCitizenshipId, 422)
    case 'in-use':
      throw platformError(IDENTITY_ERROR_CODES.inUse, 409)
    default:
      throw platformError(IDENTITY_ERROR_CODES.notAccepted, 422)
  }
}

export async function mockGetIdentityConfirmationStatus(): Promise<IdentityConfirmationStatus> {
  await wait(MOCK_LATENCY_MS)
  return readCompleted()
    ? { completed: true, verifiedName: MOCK_VERIFIED_NAME }
    : { completed: false }
}

export async function mockCancelIdentityConfirmation(): Promise<void> {
  await wait(MOCK_LATENCY_MS)
}
