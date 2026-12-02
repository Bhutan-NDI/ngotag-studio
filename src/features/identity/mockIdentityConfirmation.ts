import {
  IDENTITY_ERROR_CODES,
  type IdentityConfirmationRequest,
  type IdentityConfirmationResult,
  type IdentityProfileFlags,
} from './identityConfirmation'

/**
 * MOCK DATA for "Confirm your identity" (SCR-ONB-06), until the platform adds
 * the start and status endpoints (ngotag-platform#156) and the profile flags
 * (#157). Nothing here calls the platform or holds real data: the request is
 * fake and the name is made up.
 *
 * Off unless NEXT_PUBLIC_IDENTITY_CONFIRMATION_MOCK is 'true' (set in
 * .env.sample for local development), so an environment that leaves it out
 * calls the platform. Remove this file, and the checks for it, once the
 * endpoints exist.
 *
 * Nothing is remembered: the profile always shows the entry (unless the page
 * has `?mock=already-confirmed` or `?mock=root`), so it can be tried again.
 *
 * Add `?mock=<scenario>` to the page URL to see each state:
 *   approve (default)  waiting to be scanned, waiting for your answer, checking, confirmed
 *   admin              as approve, as a Platform Admin (changes "who to ask" with no wallet)
 *   decline            … then declined
 *   expire             waiting to be scanned until the request runs out (30 s)
 *   in-use             … then the identity is already linked to another account
 *   offline            the request can't be sent
 *   unavailable        NDI's verification service can't be reached
 *   already-confirmed  this account is already confirmed
 *   root               the root (role) account
 * Combine with `&action=accept-invitation` (or invite, approve-invitation) and
 * `&returnTo=/dashboard` to see the screen as reached from a blocked action.
 */
export const isIdentityConfirmationMocked =
  process.env.NEXT_PUBLIC_IDENTITY_CONFIRMATION_MOCK === 'true'

export type MockScenario =
  | 'approve'
  | 'admin'
  | 'decline'
  | 'expire'
  | 'in-use'
  | 'offline'
  | 'unavailable'
  | 'already-confirmed'
  | 'root'

const SCENARIOS: ReadonlySet<MockScenario> = new Set<MockScenario>([
  'approve',
  'admin',
  'decline',
  'expire',
  'in-use',
  'offline',
  'unavailable',
  'already-confirmed',
  'root',
])

/** How long a mock request stays open: 5 minutes, as SCR-ONB-06 says; 30 s with `?mock=expire`, to watch it run out. */
const MOCK_REQUEST_MS = 300_000
const MOCK_EXPIRE_SCENARIO_MS = 30_000
/** When the mock wallet scans, when the answer arrives, and when the check ends. */
const MOCK_SCANNED_AFTER_MS = 5_000
const MOCK_ANSWERED_AFTER_MS = 10_000
const MOCK_CHECKED_AFTER_MS = 13_000
const MOCK_LATENCY_MS = 600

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

interface MockRequest {
  scenario: MockScenario
  startedAt: number
  expiresAt: number
}

const requests = new Map<string, MockRequest>()

const wait = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms))

/** Thrown the way the API helpers raise a platform error. */
function platformError(errorCode: string, statusCode: number): Error {
  return Object.assign(new Error(errorCode), { errorCode, statusCode })
}

export async function mockStartIdentityConfirmation(): Promise<IdentityConfirmationRequest> {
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

  const startedAt = Date.now()
  const expiresAt =
    startedAt +
    (scenario === 'expire' ? MOCK_EXPIRE_SCENARIO_MS : MOCK_REQUEST_MS)
  const requestId = `mock-${startedAt.toString(36)}`
  requests.set(requestId, { scenario, startedAt, expiresAt })

  return {
    requestId,
    proofRequestURL: `https://example.invalid/ndi/proof-request/${requestId}`,
    deepLinkURL: `https://example.invalid/ndi/open/${requestId}`,
    expiresAt: new Date(expiresAt).toISOString(),
  }
}

/**
 * "Simulate the scan" / "Simulate approving": moves a mock request on to its
 * next step now, instead of waiting for the timer. The next status poll sees it.
 */
export function mockAdvanceIdentityConfirmation(requestId: string): void {
  const request = requests.get(requestId)
  if (!request) {
    return
  }
  const elapsed = Date.now() - request.startedAt
  const next =
    elapsed < MOCK_SCANNED_AFTER_MS
      ? MOCK_SCANNED_AFTER_MS
      : MOCK_ANSWERED_AFTER_MS
  requests.set(requestId, { ...request, startedAt: Date.now() - next })
}

export async function mockGetIdentityConfirmation(
  requestId: string,
): Promise<IdentityConfirmationResult> {
  await wait(MOCK_LATENCY_MS)
  const request = requests.get(requestId)
  if (!request) {
    throw platformError(IDENTITY_ERROR_CODES.unavailable, 404)
  }

  const now = Date.now()
  const elapsed = now - request.startedAt
  if (request.scenario === 'expire' || elapsed < MOCK_SCANNED_AFTER_MS) {
    return { status: now >= request.expiresAt ? 'expired' : 'pending' }
  }
  if (elapsed < MOCK_ANSWERED_AFTER_MS) {
    return { status: 'scanned' }
  }
  switch (request.scenario) {
    case 'decline':
      return { status: 'declined' }
    case 'in-use':
      return { status: 'identity_in_use' }
    default:
      if (elapsed < MOCK_CHECKED_AFTER_MS) {
        return { status: 'checking' }
      }
      return { status: 'confirmed', verifiedName: MOCK_VERIFIED_NAME }
  }
}
