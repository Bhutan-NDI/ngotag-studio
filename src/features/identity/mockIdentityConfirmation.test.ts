import {
  CONFIRM_IDENTITY_RETURN_PATH,
  IDENTITY_ERROR_CODES,
  stateFromError,
  stateFromStatus,
} from './identityConfirmation'
import {
  MOCK_VERIFIED_NAME,
  mockCancelIdentityConfirmation,
  mockCompleteIdentityConfirmation,
  mockGetIdentityConfirmation,
  mockProfileFlags,
  mockStartIdentityConfirmation,
  toMockScenario,
} from './mockIdentityConfirmation'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

function onPage(search: string): void {
  vi.stubGlobal('window', { location: { search } })
}

/** Runs a mock call past its pretend latency. */
async function settled<T>(promise: Promise<T>): Promise<T> {
  await vi.advanceTimersByTimeAsync(1000)
  return promise
}

async function startFailure(): Promise<unknown> {
  return settled(
    mockStartIdentityConfirmation().catch((error: unknown) => error),
  )
}

describe('mock identity confirmation', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('comes straight back to the return page with a code, standing in for the hosted page', async () => {
    onPage('')
    const started = await settled(mockStartIdentityConfirmation())
    expect(
      started.hostedPageUrl.startsWith(
        `${CONFIRM_IDENTITY_RETURN_PATH}?response_code=`,
      ),
    ).toBe(true)
    const result = await settled(mockCompleteIdentityConfirmation(started.id))
    expect(result).toEqual({
      status: 'CONFIRMED',
      verifiedName: MOCK_VERIFIED_NAME,
    })
  })

  it('returns with error= for a request that ran out or was left', async () => {
    onPage('?mock=expire')
    const expired = await settled(mockStartIdentityConfirmation())
    expect(expired.hostedPageUrl).toBe(
      `${CONFIRM_IDENTITY_RETURN_PATH}?error=expired`,
    )
    onPage('?mock=cancel')
    const left = await settled(mockStartIdentityConfirmation())
    expect(left.hostedPageUrl).toBe(
      `${CONFIRM_IDENTITY_RETURN_PATH}?error=cancelled`,
    )
    expect(
      (await settled(mockGetIdentityConfirmation(left.id, 'cancel'))).status,
    ).toBe('WAITING')
    expect(
      (await settled(mockCancelIdentityConfirmation(left.id))).status,
    ).toBe('CANCELLED')
  })

  it('maps each outcome scenario to its screen state', async () => {
    const cases = [
      ['decline', 'declined'],
      ['not-accepted', 'not_accepted'],
      ['not-citizen', 'not_citizenship_id'],
      ['in-use', 'already_used'],
    ] as const
    for (const [scenario, state] of cases) {
      const result = await settled(
        mockCompleteIdentityConfirmation(`id-${scenario}`, scenario),
      )
      expect(stateFromStatus(result.status)).toBe(state)
    }
  })

  it('checks for a while before confirming with ?mock=checking', async () => {
    const id = 'id-checking'
    expect(
      (await settled(mockCompleteIdentityConfirmation(id, 'checking'))).status,
    ).toBe('CHECKING')
    expect(
      (await settled(mockGetIdentityConfirmation(id, 'checking'))).status,
    ).toBe('CHECKING')
    expect(
      (await settled(mockGetIdentityConfirmation(id, 'checking'))).status,
    ).toBe('CONFIRMED')
  })

  it('fails to start the way the platform would', async () => {
    onPage('?mock=offline')
    expect(stateFromError(await startFailure())).toBe('offline')
    onPage('?mock=unavailable')
    expect(stateFromError(await startFailure())).toBe('service_unavailable')
    onPage('?mock=too-many')
    expect(stateFromError(await startFailure())).toBe('too_many')
    onPage('?mock=already-confirmed')
    const error = (await startFailure()) as { errorCode?: string }
    expect(error.errorCode).toBe(IDENTITY_ERROR_CODES.alreadyConfirmed)
  })

  it('reads the profile flags and scenario from the page', () => {
    onPage('?mock=root')
    expect(mockProfileFlags().isRootAccount).toBe(true)
    onPage('?mock=already-confirmed')
    expect(mockProfileFlags().isIdentityConfirmed).toBe(true)
    expect(toMockScenario('nonsense')).toBe('approve')
  })
})
