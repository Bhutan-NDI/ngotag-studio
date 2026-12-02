import { IDENTITY_ERROR_CODES, stateFromError } from './identityConfirmation'
import {
  MOCK_HOSTED_PATH,
  MOCK_VERIFIED_NAME,
  mockCompleteIdentityConfirmation,
  mockGetIdentityConfirmationStatus,
  mockProfileFlags,
  mockReturnUrl,
  mockStartIdentityConfirmation,
} from './mockIdentityConfirmation'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const RETURN = 'http://localhost:3000/profile/confirm-identity'

function onPage(search: string): void {
  const store = new Map<string, string>()
  vi.stubGlobal('window', {
    location: { search },
    sessionStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
      removeItem: (key: string) => store.delete(key),
    },
  })
}

/** Runs a mock call past its simulated latency. */
async function settle<T>(call: Promise<T>): Promise<T> {
  await vi.advanceTimersByTimeAsync(1000)
  return call
}

async function failure(call: Promise<unknown>): Promise<unknown> {
  return settle(call.catch((error: unknown) => error))
}

describe('mock identity confirmation', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('sends the person to the stand-in for the hosted page, with the return address', async () => {
    onPage('')
    const { requestId, hostedPageUrl } = await settle(
      mockStartIdentityConfirmation(RETURN),
    )
    const url = new URL(hostedPageUrl, 'http://localhost:3000')
    expect(url.pathname).toBe(MOCK_HOSTED_PATH)
    expect(url.searchParams.get('request')).toBe(requestId)
    expect(url.searchParams.get('redirectUri')).toBe(RETURN)
  })

  it('returns an answer as a response_code, and anything else as an error', () => {
    onPage('')
    const approved = new URL(mockReturnUrl(RETURN, 'r1', 'approve'))
    expect(approved.searchParams.get('response_code')).toBe('mock.approve.r1')
    expect(approved.searchParams.get('error')).toBeNull()
    const declined = new URL(mockReturnUrl(RETURN, 'r1', 'declined'))
    expect(declined.searchParams.get('error')).toBe('declined')
    expect(declined.searchParams.get('response_code')).toBeNull()
  })

  it('exchanges each answer for what the platform would decide', async () => {
    onPage('')
    expect(
      await settle(mockCompleteIdentityConfirmation('mock.approve.r1')),
    ).toEqual({ verifiedName: MOCK_VERIFIED_NAME })
    expect(
      stateFromError(
        await failure(mockCompleteIdentityConfirmation('mock.passport.r1')),
      ),
    ).toBe('not_citizenship_id')
    expect(
      stateFromError(
        await failure(mockCompleteIdentityConfirmation('mock.refused.r1')),
      ),
    ).toBe('not_accepted')
    expect(
      stateFromError(
        await failure(mockCompleteIdentityConfirmation('mock.in-use.r1')),
      ),
    ).toBe('already_used')
  })

  it('reports a completed confirmation even when the return said failed (DL-019)', async () => {
    onPage('')
    await settle(mockStartIdentityConfirmation(RETURN))
    expect(await settle(mockGetIdentityConfirmationStatus())).toEqual({
      completed: false,
    })
    mockReturnUrl(RETURN, 'r1', 'approved-but-failed')
    expect(await settle(mockGetIdentityConfirmationStatus())).toEqual({
      completed: true,
      verifiedName: MOCK_VERIFIED_NAME,
    })
    /* A new request starts with nothing completed. */
    await settle(mockStartIdentityConfirmation(RETURN))
    expect(await settle(mockGetIdentityConfirmationStatus())).toEqual({
      completed: false,
    })
  })

  it('fails to start the way the platform would', async () => {
    onPage('?mock=offline')
    expect(
      stateFromError(await failure(mockStartIdentityConfirmation(RETURN))),
    ).toBe('offline')
    onPage('?mock=unavailable')
    const unavailable = await failure(mockStartIdentityConfirmation(RETURN))
    expect(unavailable).toMatchObject({
      statusCode: 503,
      errorCode: IDENTITY_ERROR_CODES.unavailable,
    })
    expect(stateFromError(unavailable)).toBe('service_unavailable')
    onPage('?mock=already-confirmed')
    expect(
      stateFromError(await failure(mockStartIdentityConfirmation(RETURN))),
    ).toBe('already_confirmed')
  })

  it('gives the profile flags for each scenario', () => {
    expect(mockProfileFlags('approve')).toEqual({
      isRootAccount: false,
      isPlatformAdmin: false,
      isIdentityConfirmed: false,
    })
    expect(mockProfileFlags('root').isRootAccount).toBe(true)
    expect(mockProfileFlags('admin').isPlatformAdmin).toBe(true)
    expect(mockProfileFlags('already-confirmed').isIdentityConfirmed).toBe(true)
  })
})
