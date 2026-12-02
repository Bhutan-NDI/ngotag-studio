import {
  CONFIRM_IDENTITY_RETURN_PATH,
  IDENTITY_ERROR_CODES,
  type IdentityConfirmationResult,
  type IdentityConfirmationStart,
  type IdentityProfileFlags,
} from './identityConfirmation'

/**
 * MOCK DATA for "Confirm your identity" (SCR-ONB-06), until the platform's
 * hosted-flow endpoints (ngotag-platform#161) and profile flags (#157) are
 * deployed. Nothing here calls the platform or holds real data.
 *
 * Off unless NEXT_PUBLIC_IDENTITY_CONFIRMATION_MOCK is 'true' (set in
 * .env.sample for local development), so an environment that leaves it out
 * calls the platform. Remove this file, and the checks for it, once the
 * endpoints exist.
 *
 * There is no hosted page in mock mode: "Confirm with my NDI wallet" goes
 * straight to Studio's own return page, the way the hosted page would come
 * back, with a mock `response_code` or an `error`.
 *
 * Add `?mock=<scenario>` to the page URL to see each state:
 *   approve (default)  confirmed
 *   admin              as approve, as a Platform Admin
 *   checking           checking for a few seconds, then confirmed
 *   decline            declined in the wallet
 *   expire             the request ran out (error=expired)
 *   cancel             left the hosted page without answering (error=cancelled)
 *   not-accepted       the answer could not be accepted
 *   not-citizen        a passport or work permit was shared
 *   in-use             the identity is already linked to another account
 *   offline            the request can't be sent
 *   unavailable        NDI's verification service can't be reached
 *   too-many           more than 10 requests this hour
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
  | 'checking'
  | 'decline'
  | 'expire'
  | 'cancel'
  | 'not-accepted'
  | 'not-citizen'
  | 'in-use'
  | 'offline'
  | 'unavailable'
  | 'too-many'
  | 'already-confirmed'
  | 'root'

const SCENARIOS: ReadonlySet<string> = new Set<MockScenario>([
  'approve',
  'admin',
  'checking',
  'decline',
  'expire',
  'cancel',
  'not-accepted',
  'not-citizen',
  'in-use',
  'offline',
  'unavailable',
  'too-many',
  'already-confirmed',
  'root',
])

const MOCK_LATENCY_MS = 600
/** How many status checks `?mock=checking` answers CHECKING to. */
const MOCK_CHECKING_POLLS = 2

export const MOCK_VERIFIED_NAME = 'Pema Choden'

/** A known scenario, or 'approve'. */
export function toMockScenario(value: string | null | undefined): MockScenario {
  return value && SCENARIOS.has(value) ? (value as MockScenario) : 'approve'
}

/** The scenario from `?mock=` on the current page; 'approve' when absent or unknown. */
export function currentMockScenario(): MockScenario {
  if (typeof window === 'undefined') {
    return 'approve'
  }
  return toMockScenario(new URLSearchParams(window.location.search).get('mock'))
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

/** Where the hosted page would send the browser back for this scenario. */
function mockReturnQuery(scenario: MockScenario, id: string): string {
  switch (scenario) {
    case 'expire':
      return 'error=expired'
    case 'cancel':
      return 'error=cancelled'
    default:
      return `response_code=${encodeURIComponent(`code-${id}`)}`
  }
}

export async function mockStartIdentityConfirmation(): Promise<IdentityConfirmationStart> {
  await wait(MOCK_LATENCY_MS)
  const scenario = currentMockScenario()
  if (scenario === 'offline') {
    /* No status: the request never reached the platform, as the API helpers report it. */
    throw new Error('Please check your internet connectivity and try again')
  }
  if (scenario === 'unavailable') {
    throw platformError(IDENTITY_ERROR_CODES.unavailable, 503)
  }
  if (scenario === 'too-many') {
    throw platformError(IDENTITY_ERROR_CODES.tooMany, 429)
  }
  if (scenario === 'already-confirmed') {
    throw platformError(IDENTITY_ERROR_CODES.alreadyConfirmed, 409)
  }
  const now = Date.now()
  const id = `mock-${now.toString(36)}`
  return {
    id,
    hostedPageUrl: `${CONFIRM_IDENTITY_RETURN_PATH}?${mockReturnQuery(scenario, id)}`,
    expiresAt: new Date(now + 300_000).toISOString(),
  }
}

/** Status checks answered so far, per request, for `?mock=checking`. */
const checkingPolls = new Map<string, number>()

function mockOutcome(
  id: string,
  scenario: MockScenario,
): IdentityConfirmationResult {
  switch (scenario) {
    case 'decline':
      return { status: 'DECLINED' }
    case 'expire':
      return { status: 'TIMED_OUT' }
    case 'cancel':
      return { status: 'WAITING' }
    case 'not-accepted':
      return { status: 'FAILED' }
    case 'not-citizen':
      return { status: 'NOT_CITIZENSHIP_ID' }
    case 'in-use':
      return { status: 'ALREADY_USED' }
    case 'checking': {
      const polls = checkingPolls.get(id) ?? 0
      checkingPolls.set(id, polls + 1)
      if (polls < MOCK_CHECKING_POLLS) {
        return { status: 'CHECKING' }
      }
      return { status: 'CONFIRMED', verifiedName: MOCK_VERIFIED_NAME }
    }
    default:
      return { status: 'CONFIRMED', verifiedName: MOCK_VERIFIED_NAME }
  }
}

export async function mockCompleteIdentityConfirmation(
  id: string,
  scenario?: string,
): Promise<IdentityConfirmationResult> {
  await wait(MOCK_LATENCY_MS)
  return mockOutcome(id, toMockScenario(scenario))
}

export async function mockGetIdentityConfirmation(
  id: string,
  scenario?: string,
): Promise<IdentityConfirmationResult> {
  await wait(MOCK_LATENCY_MS)
  return mockOutcome(id, toMockScenario(scenario))
}

export async function mockCancelIdentityConfirmation(
  id: string,
): Promise<IdentityConfirmationResult> {
  await wait(MOCK_LATENCY_MS)
  checkingPolls.delete(id)
  return { status: 'CANCELLED' }
}
