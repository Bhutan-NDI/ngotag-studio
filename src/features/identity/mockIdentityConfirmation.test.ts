import {
  IDENTITY_ERROR_CODES,
  stateFromError,
  stateFromStatus,
} from './identityConfirmation'
import {
  MOCK_VERIFIED_NAME,
  mockAdvanceIdentityConfirmation,
  mockGetIdentityConfirmation,
  mockProfileFlags,
  mockStartIdentityConfirmation,
} from './mockIdentityConfirmation'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

function onPage(search: string): void {
  vi.stubGlobal('window', { location: { search } })
}

/** Starts a mock request and reports its status about `ms` + 1 s after it opened. */
async function statusAfter(ms: number): Promise<string> {
  const starting = mockStartIdentityConfirmation()
  await vi.advanceTimersByTimeAsync(1000)
  const { requestId } = await starting
  await vi.advanceTimersByTimeAsync(ms)
  const polled = mockGetIdentityConfirmation(requestId)
  await vi.advanceTimersByTimeAsync(1000)
  return (await polled).status
}

/** What the screen shows for a mock start that fails. */
async function startFailure(): Promise<unknown> {
  const caught = mockStartIdentityConfirmation().catch(
    (error: unknown) => error,
  )
  await vi.advanceTimersByTimeAsync(1000)
  return caught
}

describe('mock identity confirmation', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('goes waiting to be scanned, waiting for your answer, checking, then confirmed', async () => {
    onPage('')
    expect(await statusAfter(0)).toBe('pending')
    expect(await statusAfter(5_000)).toBe('scanned')
    expect(await statusAfter(10_000)).toBe('checking')

    const starting = mockStartIdentityConfirmation()
    await vi.advanceTimersByTimeAsync(1000)
    const { requestId, proofRequestURL, expiresAt } = await starting
    expect(proofRequestURL).toContain('example.invalid')
    expect(Date.parse(expiresAt)).toBeGreaterThan(Date.now())
    await vi.advanceTimersByTimeAsync(13_000)
    const polled = mockGetIdentityConfirmation(requestId)
    await vi.advanceTimersByTimeAsync(1000)
    expect(await polled).toEqual({
      status: 'confirmed',
      verifiedName: MOCK_VERIFIED_NAME,
    })
  })

  it.each([
    ['?mock=decline', 'declined'],
    ['?mock=in-use', 'identity_in_use'],
    ['?mock=expire', 'pending'],
  ])('%s answers %s', async (search, status) => {
    onPage(search)
    expect(await statusAfter(10_000)).toBe(status)
  })

  it('moves on a step at a time when simulated', async () => {
    onPage('')
    const starting = mockStartIdentityConfirmation()
    await vi.advanceTimersByTimeAsync(1000)
    const { requestId } = await starting
    const poll = async (): Promise<string> => {
      const polled = mockGetIdentityConfirmation(requestId)
      await vi.advanceTimersByTimeAsync(1000)
      return (await polled).status
    }
    mockAdvanceIdentityConfirmation(requestId)
    expect(await poll()).toBe('scanned')
    mockAdvanceIdentityConfirmation(requestId)
    expect(await poll()).toBe('checking')
  })

  it('expires once the request runs out', async () => {
    onPage('?mock=expire')
    expect(await statusAfter(30_000)).toBe('expired')
  })

  it.each([
    ['?mock=offline', 'offline'],
    ['?mock=unavailable', 'service_unavailable'],
    ['?mock=already-confirmed', 'already_confirmed'],
  ])('%s fails to start as the screen’s %s state', async (search, state) => {
    onPage(search)
    expect(stateFromError(await startFailure())).toBe(state)
  })

  it('raises the platform’s own error codes', async () => {
    onPage('?mock=unavailable')
    expect(await startFailure()).toMatchObject({
      statusCode: 503,
      errorCode: IDENTITY_ERROR_CODES.unavailable,
    })
  })

  it('maps every mock status onto a SCR-ONB-06 state', () => {
    const later = new Date(Date.now() + 60_000).toISOString()
    expect(stateFromStatus('checking', later, Date.now())).toBe('checking')
    expect(stateFromStatus('identity_in_use', later, Date.now())).toBe(
      'already_used',
    )
  })

  it('gives the profile flags for each scenario', () => {
    onPage('')
    expect(mockProfileFlags()).toEqual({
      isRootAccount: false,
      isPlatformAdmin: false,
      isIdentityConfirmed: false,
    })
    onPage('?mock=root')
    expect(mockProfileFlags()).toMatchObject({ isRootAccount: true })
    onPage('?mock=admin')
    expect(mockProfileFlags()).toMatchObject({ isPlatformAdmin: true })
    onPage('?mock=already-confirmed')
    expect(mockProfileFlags()).toMatchObject({ isIdentityConfirmed: true })
  })
})
