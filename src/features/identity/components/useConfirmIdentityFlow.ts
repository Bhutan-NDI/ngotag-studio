'use client'

import {
  type BlockedAction,
  CHECKING_POLL_LIMIT,
  CHECKING_POLL_MS,
  CONFIRM_IDENTITY_RETURN_PATH,
  type ConfirmIdentityState,
  type IdentityConfirmationResult,
  type IdentityProfileFlags,
  PENDING_STORAGE_KEY,
  type PendingConfirmation,
  RETURN_AFTER_SUCCESS_MS,
  initialStateFor,
  parsePendingConfirmation,
  returnStep,
  safeHostedPageUrl,
  stateFromError,
  stateFromErrorHint,
  stateFromStatus,
} from '@/features/identity/identityConfirmation'
import {
  cancelIdentityConfirmation,
  completeIdentityConfirmation,
  getIdentityConfirmation,
  startIdentityConfirmation,
} from '@/app/api/identityConfirmation'
import {
  currentMockScenario,
  isIdentityConfirmationMocked,
  mockProfileFlags,
} from '@/features/identity/mockIdentityConfirmation'
import { useCallback, useEffect, useRef, useState } from 'react'

import { apiStatusCodes } from '@/config/CommonConstant'
import { getUserProfile } from '@/app/api/Auth'
import { useAppSelector } from '@/lib/hooks'
import { useRouter } from 'next/navigation'

/** Back from the NDI Hosted Verification page: what it returned with. */
export interface HostedReturn {
  responseCode?: string
  /** A hint only (DL-019): the platform's status decides. */
  errorHint?: string
}

function readPending(): PendingConfirmation | null {
  try {
    return parsePendingConfirmation(
      window.sessionStorage.getItem(PENDING_STORAGE_KEY),
    )
  } catch {
    return null
  }
}

function writePending(pending: PendingConfirmation | null): void {
  try {
    if (pending) {
      window.sessionStorage.setItem(
        PENDING_STORAGE_KEY,
        JSON.stringify(pending),
      )
    } else {
      window.sessionStorage.removeItem(PENDING_STORAGE_KEY)
    }
  } catch {
    /* Storage off (a private window): the return then shows "Request not found". */
  }
}

/** Platform codes that are an answer in themselves, not a reason to ask for the status. */
function isDefiniteError(error: unknown): boolean {
  const { statusCode, errorCode } = (error ?? {}) as {
    statusCode?: number
    errorCode?: string
  }
  return statusCode === undefined || Boolean(errorCode?.startsWith('IDENTITY_'))
}

const wait = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms))

/**
 * The SCR-ONB-06 flow through the NDI Hosted Verification page:
 * Default → (start) → the hosted page → the return page → complete or status →
 * an outcome. `returned` is set on the return page only.
 */
export function useConfirmIdentityFlow({
  returnTo: returnToProp,
  action: actionProp,
  returned,
}: {
  returnTo?: string
  action?: BlockedAction
  returned?: HostedReturn
}): {
  state: ConfirmIdentityState
  verifiedName?: string
  returnTo?: string
  action?: BlockedAction
  /** Whether the screen knows which state to start in. */
  ready: boolean
  /** Checking has gone on longer than expected: offer "Check again". */
  stalled: boolean
  start: () => Promise<void>
  retry: () => void
  checkAgain: () => void
  goBack: () => void
} {
  const router = useRouter()
  const token = useAppSelector((s) => s.auth.token)

  const [state, setState] = useState<ConfirmIdentityState>(
    returned ? 'checking' : 'default',
  )
  const [verifiedName, setVerifiedName] = useState<string | undefined>()
  const [ready, setReady] = useState(Boolean(returned))
  const [stalled, setStalled] = useState(false)
  /* On the return page, the blocked action comes back from session storage. */
  const [pending, setPending] = useState<PendingConfirmation | null>(null)
  const begun = useRef(false)
  const alive = useRef(true)

  const returnTo = returned ? pending?.returnTo : returnToProp
  const action = returned ? pending?.action : actionProp
  const back = returnTo ?? '/profile'

  useEffect(() => {
    alive.current = true
    return (): void => {
      alive.current = false
    }
  }, [])

  /* An anchored account, or a role account, is not offered the request. */
  useEffect(() => {
    if (returned) {
      return
    }
    if (isIdentityConfirmationMocked) {
      const mocked = mockProfileFlags()
      setState(initialStateFor(mocked))
      setReady(true)
      return
    }
    if (!token) {
      setReady(true)
      return
    }
    let cancelled = false
    getUserProfile(token)
      .then((response) => {
        if (
          !cancelled &&
          typeof response !== 'string' &&
          response?.data?.statusCode === apiStatusCodes.API_STATUS_SUCCESS
        ) {
          const profile = response.data.data as IdentityProfileFlags
          const initial = initialStateFor(profile)
          setState((current) => (current === 'default' ? initial : current))
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) {
          setReady(true)
        }
      })
    return (): void => {
      cancelled = true
    }
  }, [token, returned])

  /** Shows a result; anything but CHECKING ends the request here. */
  const settle = useCallback((next: ConfirmIdentityState, name?: string) => {
    if (!alive.current) {
      return
    }
    if (next !== 'checking') {
      writePending(null)
    }
    if (next === 'success') {
      setVerifiedName(name)
    }
    setState(next)
  }, [])

  /** CHECKING: ask again a few times, then offer "Check again". */
  const pollWhileChecking = useCallback(
    async (request: PendingConfirmation): Promise<void> => {
      setStalled(false)
      for (let attempt = 0; attempt < CHECKING_POLL_LIMIT; attempt += 1) {
        await wait(CHECKING_POLL_MS)
        if (!alive.current) {
          return
        }
        try {
          const result = await getIdentityConfirmation(
            request.id,
            request.mockScenario,
          )
          if (result.status !== 'CHECKING') {
            settle(stateFromStatus(result.status), result.verifiedName)
            return
          }
        } catch (error) {
          if (isDefiniteError(error) && stateFromError(error) !== 'offline') {
            settle(stateFromError(error))
            return
          }
          /* A dropped check, or one too many this minute: ask again. */
        }
      }
      if (alive.current) {
        setStalled(true)
      }
    },
    [settle],
  )

  const show = useCallback(
    (request: PendingConfirmation, result: IdentityConfirmationResult) => {
      if (result.status === 'CHECKING') {
        setState('checking')
        void pollWhileChecking(request)
        return
      }
      settle(stateFromStatus(result.status), result.verifiedName)
    },
    [pollWhileChecking, settle],
  )

  /** Without a response_code: the status first, and an open request is cancelled. */
  const finishFromStatus = useCallback(
    async (request: PendingConfirmation, hint?: string): Promise<void> => {
      const result = await getIdentityConfirmation(
        request.id,
        request.mockScenario,
      )
      if (result.status !== 'WAITING') {
        show(request, result)
        return
      }
      await cancelIdentityConfirmation(request.id).catch(() => undefined)
      settle(stateFromErrorHint(hint))
    },
    [settle, show],
  )

  const finish = useCallback(
    async (request: PendingConfirmation): Promise<void> => {
      setState('checking')
      const { responseCode, errorHint } = returned ?? {}
      try {
        if (returnStep(responseCode) === 'status') {
          await finishFromStatus(request, errorHint)
          return
        }
        try {
          const result = await completeIdentityConfirmation(
            request.id,
            responseCode as string,
            request.mockScenario,
          )
          show(request, result)
        } catch (error) {
          if (isDefiniteError(error)) {
            throw error
          }
          /* The code may be spent (a refresh, a second tab): the status still says how it ended. */
          await finishFromStatus(request, errorHint)
        }
      } catch (error) {
        const next = stateFromError(error)
        /* Offline keeps the request, so Retry can finish it. */
        if (next === 'offline') {
          setState(next)
          return
        }
        settle(next)
      }
    },
    [returned, finishFromStatus, settle, show],
  )

  /* The return page: finish the stored request once, and drop the code from the address bar. */
  useEffect(() => {
    if (!returned || begun.current) {
      return
    }
    begun.current = true
    window.history.replaceState(null, '', CONFIRM_IDENTITY_RETURN_PATH)
    const stored = readPending()
    setPending(stored)
    if (!stored) {
      setState('lost')
      return
    }
    void finish(stored)
  }, [returned, finish])

  /*
   * Nothing is sent on arrival: the request goes out only when the person
   * chooses "Confirm with my NDI wallet" (SCR-ONB-06, Proof request sent).
   */
  const start = useCallback(async (): Promise<void> => {
    setState('starting')
    setVerifiedName(undefined)
    try {
      const started = await startIdentityConfirmation()
      const url = safeHostedPageUrl(started?.hostedPageUrl)
      if (!started?.id || !url) {
        setState('service_unavailable')
        return
      }
      writePending({
        id: started.id,
        returnTo,
        action,
        mockScenario: isIdentityConfirmationMocked
          ? currentMockScenario()
          : undefined,
      })
      window.location.assign(url)
    } catch (error) {
      setState(stateFromError(error))
    }
  }, [returnTo, action])

  const retry = useCallback((): void => {
    const stored = returned ? readPending() : null
    if (stored) {
      void finish(stored)
    } else {
      void start()
    }
  }, [returned, finish, start])

  const checkAgain = useCallback((): void => {
    const stored = readPending()
    if (stored) {
      void pollWhileChecking(stored)
    } else {
      setState('lost')
    }
  }, [pollWhileChecking])

  const goBack = useCallback((): void => {
    router.push(back)
  }, [router, back])

  /* Success returns to the blocked action by itself after a short pause. */
  useEffect(() => {
    if (state !== 'success') {
      return
    }
    const timer = setTimeout(goBack, RETURN_AFTER_SUCCESS_MS)
    return (): void => clearTimeout(timer)
  }, [state, goBack])

  return {
    state,
    verifiedName,
    returnTo,
    action,
    ready,
    stalled,
    start,
    retry,
    checkAgain,
    goBack,
  }
}
