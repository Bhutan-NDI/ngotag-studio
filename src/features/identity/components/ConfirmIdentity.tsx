'use client'

import {
  type BlockedAction,
  type ConfirmIdentityState,
  type IdentityConfirmationRequest,
  type IdentityProfileFlags,
  RETURN_AFTER_SUCCESS_MS,
  STATUS_POLL_MS,
  formatCountdown,
  initialStateFor,
  isInFlight,
  isPastDeadline,
  isTransientPollError,
  stateFromError,
  stateFromStatus,
} from '@/features/identity/identityConfirmation'
import {
  Outcome,
  PLAIN_LINK,
  PrimaryButton,
  ScanArea,
  SecondaryButton,
  StartingStatus,
  StoreLinks,
} from './ConfirmIdentityParts'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  blockedActionLine,
  ndiSupportEmail,
  safetyLine,
  confirmIdentityText as t,
} from '@/features/identity/strings'
import { dzongkhaBodyStack, dzongkhaFontVariable } from '@/lib/dzongkha-font'
import {
  getIdentityConfirmation,
  startIdentityConfirmation,
} from '@/app/api/identityConfirmation'
import {
  isIdentityConfirmationMocked,
  mockAdvanceIdentityConfirmation,
  mockProfileFlags,
} from '@/features/identity/mockIdentityConfirmation'

import { PageHeader } from '@/components/bhutanndi/ui/PageHeader'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import { apiStatusCodes } from '@/config/CommonConstant'
import { getUserProfile } from '@/app/api/Auth'
import { logoutUser } from '@/utils/session'
import { useAppSelector } from '@/lib/hooks'
import { useIsMobile } from '@/hooks/use-mobile'
import { useRouter } from 'next/navigation'

interface ConfirmIdentityProps {
  /** Where the person came from, to return to with the action ready to retry. Checked by safeReturnTo. */
  returnTo?: string
  /** The blocked action, when they came from one (FLOW-ONB-02 E15). Absent from account settings. */
  action?: BlockedAction
}

/**
 * SCR-ONB-06 "Confirm your identity" (UX-EW-01 v0.25, ADR-001, UXD-61).
 *
 * One NDI wallet scan ties this account to one citizen. Reached inline from an
 * action that needs it (`returnTo` and `action`), and from account settings.
 * It says what is kept before the person approves, and never shows the
 * citizenship ID or the anchor: the platform sends neither, only the verified
 * name once confirmed.
 */
export default function ConfirmIdentity({
  returnTo,
  action,
}: ConfirmIdentityProps): React.JSX.Element {
  const router = useRouter()
  const sameDevice = useIsMobile()
  const token = useAppSelector((state) => state.auth.token)

  const [state, setState] = useState<ConfirmIdentityState>('default')
  const [flags, setFlags] = useState<IdentityProfileFlags | null>(null)
  const [request, setRequest] = useState<IdentityConfirmationRequest | null>(
    null,
  )
  const [verifiedName, setVerifiedName] = useState<string | undefined>()
  const [starting, setStarting] = useState(false)
  /* Whether the profile has said which state to start in (or can't say). */
  const [profileChecked, setProfileChecked] = useState(false)
  /* The open request; a late answer for any other (e.g. one cancelled) is ignored. */
  const currentRequestId = useRef<string | null>(null)

  const back = returnTo ?? '/profile'
  const safety = action ? safetyLine[action] : undefined

  /* An anchored account, or a role account, is not offered the scan. */
  useEffect(() => {
    if (isIdentityConfirmationMocked) {
      const mocked = mockProfileFlags()
      setFlags(mocked)
      setState(initialStateFor(mocked))
      setProfileChecked(true)
      return
    }
    if (!token) {
      setProfileChecked(true)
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
          setFlags(profile)
          const initial = initialStateFor(profile)
          setState((current) => (current === 'default' ? initial : current))
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) {
          setProfileChecked(true)
        }
      })
    return (): void => {
      cancelled = true
    }
  }, [token])

  const goBack = useCallback((): void => {
    router.push(back)
  }, [router, back])

  const start = useCallback(async (): Promise<void> => {
    setStarting(true)
    setVerifiedName(undefined)
    try {
      const started = await startIdentityConfirmation()
      currentRequestId.current = started.requestId
      setRequest(started)
      setState('waiting_scan')
    } catch (error) {
      currentRequestId.current = null
      setRequest(null)
      setState(stateFromError(error))
    } finally {
      setStarting(false)
    }
  }, [])

  /*
   * Nothing is sent on arrival: the screen opens on Default, and the request
   * goes out only when the person chooses "Confirm with my NDI wallet"
   * (SCR-ONB-06, Proof request sent).
   */
  const cancel = (): void => {
    currentRequestId.current = null
    setRequest(null)
    setState('default')
  }

  const inFlight = request !== null && isInFlight(state)

  /* The countdown while the wallet can still answer. */
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!inFlight) {
      return
    }
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return (): void => clearInterval(timer)
  }, [inFlight])
  const timeLeft = request
    ? formatCountdown(
        Math.max(0, Math.ceil((Date.parse(request.expiresAt) - now) / 1000)),
      )
    : undefined

  /* Ask where the request stands until it ends; one call at a time. */
  useEffect(() => {
    if (!inFlight || !request) {
      return
    }
    const { requestId } = request
    /* Per request: a call still out for an earlier one neither blocks this one nor lands on it. */
    let busy = false
    let stopped = false
    const isStale = (): boolean =>
      stopped || currentRequestId.current !== requestId
    const timer = setInterval(async () => {
      if (busy) {
        return
      }
      busy = true
      try {
        const result = await getIdentityConfirmation(requestId)
        if (isStale()) {
          return
        }
        const next = stateFromStatus(
          result.status,
          request.expiresAt,
          Date.now(),
        )
        if (next === 'success') {
          setVerifiedName(result.verifiedName)
        }
        setState((current) => (isInFlight(current) ? next : current))
      } catch (error) {
        if (isStale()) {
          return
        }
        /*
         * A dropped poll, or one too many this minute (429), is retried on the
         * next tick; only a definite answer ends it, or the deadline passing.
         */
        if (!isTransientPollError(error)) {
          const next = stateFromError(error)
          setState((current) => (isInFlight(current) ? next : current))
        } else if (isPastDeadline(request.expiresAt, Date.now())) {
          setState((current) => (isInFlight(current) ? 'timed_out' : current))
        }
      } finally {
        busy = false
      }
    }, STATUS_POLL_MS)
    return (): void => {
      stopped = true
      clearInterval(timer)
    }
  }, [inFlight, request])

  /* Success returns to the blocked action by itself after a short pause. */
  useEffect(() => {
    if (state !== 'success') {
      return
    }
    const timer = setTimeout(goBack, RETURN_AFTER_SUCCESS_MS)
    return (): void => clearTimeout(timer)
  }, [state, goBack])

  const tryAgainActions = (
    <>
      <PrimaryButton onClick={start} disabled={starting}>
        {t.tryAgain}
      </PrimaryButton>
      <SecondaryButton onClick={goBack}>{t.notNow}</SecondaryButton>
    </>
  )

  return (
    <div
      className={`${dzongkhaFontVariable} ${dzongkhaBodyStack} flex flex-col gap-6`}
    >
      <PageHeader
        crumbs={[
          { label: t.breadcrumbProfile, href: '/profile' },
          { label: t.pageTitle },
        ]}
        title={t.pageTitle}
      />
      <p className="text-bhutanndi-muted m-0 -mt-3 text-[15px] leading-[1.6]">
        {t.pageLead}
      </p>

      <Panel className="flex flex-col gap-5">
        {action ? (
          <p className="text-bhutanndi-strong m-0 text-[15px] leading-[1.6] font-semibold">
            {blockedActionLine[action]}
          </p>
        ) : null}
        {/* SPEC body in every state: what is asked and kept, before the person approves. */}
        <p className="text-bhutanndi-body m-0 text-[14.5px] leading-[1.65]">
          {t.body}
        </p>

        <div aria-live="polite" className="flex min-w-0 flex-col gap-4">
          {state === 'default' && starting ? <StartingStatus /> : null}

          {state === 'default' && !starting && profileChecked ? (
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-bhutanndi-strong m-0 basis-full text-[16px] font-semibold">
                {t.statusHeading.default}
              </p>
              <PrimaryButton onClick={start} disabled={starting}>
                {t.confirm}
              </PrimaryButton>
              <SecondaryButton onClick={goBack}>{t.notNow}</SecondaryButton>
              <button
                type="button"
                className={PLAIN_LINK}
                onClick={(): void => setState('no_wallet')}
              >
                {t.noWalletLink}
              </button>
            </div>
          ) : null}

          {inFlight && request ? (
            <ScanArea
              request={request}
              stage={state as 'waiting_scan' | 'waiting_answer' | 'checking'}
              sameDevice={sameDevice}
              mock={isIdentityConfirmationMocked}
              timeLeft={timeLeft}
              onSimulate={(): void =>
                mockAdvanceIdentityConfirmation(request.requestId)
              }
              onCancel={cancel}
            />
          ) : null}

          {state === 'success' ? (
            <Outcome
              tone="success"
              heading={t.statusHeading.success}
              actions={
                <PrimaryButton onClick={goBack}>{t.continue}</PrimaryButton>
              }
            >
              <p className="m-0 font-semibold">
                {verifiedName ? t.success(verifiedName) : t.successNoName}
              </p>
            </Outcome>
          ) : null}

          {state === 'declined' ? (
            <Outcome
              tone="alert"
              heading={t.statusHeading.declined}
              safety={safety}
              actions={tryAgainActions}
            >
              <p className="m-0">{t.declined}</p>
            </Outcome>
          ) : null}

          {state === 'timed_out' ? (
            <Outcome
              tone="alert"
              heading={t.statusHeading.timedOut}
              safety={safety}
              actions={tryAgainActions}
            >
              <p className="m-0">{t.timedOut}</p>
            </Outcome>
          ) : null}

          {state === 'service_unavailable' ? (
            <Outcome
              tone="alert"
              heading={t.statusHeading.serviceUnavailable}
              safety={safety}
              actions={tryAgainActions}
            >
              <p className="m-0">{t.serviceUnavailable}</p>
            </Outcome>
          ) : null}

          {state === 'offline' ? (
            <Outcome
              tone="alert"
              heading={t.statusHeading.offline}
              safety={safety}
              actions={
                <>
                  <PrimaryButton onClick={start} disabled={starting}>
                    {t.retry}
                  </PrimaryButton>
                  <SecondaryButton onClick={goBack}>{t.notNow}</SecondaryButton>
                </>
              }
            >
              <p className="m-0">{t.offline}</p>
            </Outcome>
          ) : null}

          {state === 'no_wallet' ? (
            <Outcome
              tone="alert"
              heading={t.statusHeading.noWallet}
              safety={safety}
              actions={
                <>
                  <PrimaryButton onClick={(): void => setState('default')}>
                    {t.haveItNow}
                  </PrimaryButton>
                  <SecondaryButton onClick={goBack}>{t.notNow}</SecondaryButton>
                </>
              }
            >
              <p className="m-0">{t.noWallet}</p>
              <p className="text-bhutanndi-body m-0">
                {flags?.isPlatformAdmin
                  ? t.noWalletWhoToAskAdmin
                  : t.noWalletWhoToAskOfficial}
              </p>
              <StoreLinks />
            </Outcome>
          ) : null}

          {state === 'already_used' ? (
            <Outcome
              tone="alert"
              heading={t.statusHeading.alreadyUsed}
              safety={safety}
              actions={
                <>
                  <PrimaryButton onClick={(): void => void logoutUser()}>
                    {t.signInExisting}
                  </PrimaryButton>
                  <a className={PLAIN_LINK} href={`mailto:${ndiSupportEmail}`}>
                    {t.contactSupport}
                  </a>
                </>
              }
            >
              <p className="m-0">{t.alreadyUsed}</p>
            </Outcome>
          ) : null}

          {state === 'already_confirmed' || state === 'role_account' ? (
            <Outcome
              tone={state === 'already_confirmed' ? 'success' : 'alert'}
              heading={
                state === 'already_confirmed'
                  ? t.statusHeading.alreadyConfirmed
                  : t.statusHeading.roleAccount
              }
              actions={
                <SecondaryButton onClick={goBack}>
                  {returnTo ? t.continue : t.backToProfile}
                </SecondaryButton>
              }
            >
              <p className="m-0">
                {state === 'already_confirmed'
                  ? t.alreadyConfirmed
                  : t.roleAccount}
              </p>
            </Outcome>
          ) : null}
        </div>
      </Panel>
    </div>
  )
}
