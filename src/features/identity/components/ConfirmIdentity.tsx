'use client'

import {
  type ConfirmIdentityState,
  type IdentityConfirmationRequest,
  STATUS_POLL_MS,
  formatCountdown,
  initialStateFor,
  isTerminal,
  secondsLeft,
  stateFromErrorCode,
  stateFromStatus,
} from '@/features/identity/identityConfirmation'
import {
  GROWING_BUTTON,
  IntroActions,
  Outcome,
  RequestNotice,
  ScanArea,
  TryAgain,
} from './ConfirmIdentityParts'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { dzongkhaBodyStack, dzongkhaFontVariable } from '@/lib/dzongkha-font'
import {
  getIdentityConfirmation,
  startIdentityConfirmation,
} from '@/app/api/identityConfirmation'
import {
  confirmIdentityText as t,
  walletStoreLinks,
} from '@/features/identity/strings'

import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import { PageHeader } from '@/components/bhutanndi/ui/PageHeader'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import { apiStatusCodes } from '@/config/CommonConstant'
import { getUserProfile } from '@/app/api/Auth'
import { useAppSelector } from '@/lib/hooks'
import { useIsMobile } from '@/hooks/use-mobile'
import { useRouter } from 'next/navigation'

interface ConfirmIdentityProps {
  /** Where to go once confirmed: the action that needed it. Already checked by safeReturnTo. */
  returnTo?: string
}

/**
 * "Confirm your identity" (ADR-001 Decision 5 and Transparency, UX-EW-01).
 *
 * One Bhutan NDI Wallet scan ties this account to one citizen. Before anything
 * is sent it says what is asked and what is kept. It is reached from the
 * profile, and from any action refused with E15 (`returnTo` brings the person
 * back to it). It never shows the citizenship ID or the anchor: the platform
 * never sends either, only the verified name once confirmed.
 */
export default function ConfirmIdentity({
  returnTo,
}: ConfirmIdentityProps): React.JSX.Element {
  const router = useRouter()
  const isMobile = useIsMobile()
  const token = useAppSelector((state) => state.auth.token)

  const [state, setState] = useState<ConfirmIdentityState>('intro')
  const [request, setRequest] = useState<IdentityConfirmationRequest | null>(
    null,
  )
  const [verifiedName, setVerifiedName] = useState<string | undefined>()
  const [starting, setStarting] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const polling = useRef(false)

  /* A confirmed account, or the root account, lands on that, not on a new request. */
  useEffect(() => {
    if (!token) {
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
          const initial = initialStateFor(response.data.data)
          setState((current) => (current === 'intro' ? initial : current))
        }
      })
      .catch(() => undefined)
    return (): void => {
      cancelled = true
    }
  }, [token])

  const start = useCallback(async (): Promise<void> => {
    setStarting(true)
    setVerifiedName(undefined)
    try {
      const started = await startIdentityConfirmation()
      setRequest(started)
      setNow(Date.now())
      setState('waiting')
    } catch (error) {
      setRequest(null)
      setState(stateFromErrorCode((error as { errorCode?: string })?.errorCode))
    } finally {
      setStarting(false)
    }
  }, [])

  const reset = (): void => {
    setRequest(null)
    setState('intro')
  }

  const active =
    request !== null && (state === 'waiting' || state === 'scanned')

  /* The countdown, and a request that runs out before the platform says so. */
  useEffect(() => {
    if (!active || !request) {
      return
    }
    const timer = setInterval(() => {
      const current = Date.now()
      setNow(current)
      if (secondsLeft(request.expiresAt, current) === 0) {
        setState('timed_out')
      }
    }, 1000)
    return (): void => clearInterval(timer)
  }, [active, request])

  /* Ask where the request stands until it ends. One call at a time. */
  useEffect(() => {
    if (!active || !request) {
      return
    }
    const timer = setInterval(async () => {
      if (polling.current) {
        return
      }
      polling.current = true
      try {
        const result = await getIdentityConfirmation(request.requestId)
        const next = stateFromStatus(
          result.status,
          request.expiresAt,
          Date.now(),
        )
        if (next === 'approved') {
          setVerifiedName(result.verifiedName)
        }
        setState((current) => (isTerminal(current) ? current : next))
      } catch (error) {
        const code = (error as { errorCode?: string })?.errorCode
        /* A dropped poll is retried on the next tick; only a definite answer ends it. */
        if (code) {
          setState((current) => {
            if (isTerminal(current)) {
              return current
            }
            return stateFromErrorCode(code)
          })
        }
      } finally {
        polling.current = false
      }
    }, STATUS_POLL_MS)
    return (): void => clearInterval(timer)
  }, [active, request])

  const finish = (): void => {
    router.push(returnTo ?? '/profile')
  }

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

      <Panel className="flex flex-col gap-6">
        <p className="text-bhutanndi-muted m-0 max-w-[70ch] text-[14px] leading-[1.65]">
          {returnTo ? `${t.whyNeededForAction} ` : ''}
          {t.lead}
        </p>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <RequestNotice />
          <div aria-live="polite" className="flex min-w-0 flex-col gap-4">
            {state === 'intro' ? (
              <IntroActions
                starting={starting}
                onStart={start}
                onNoWallet={(): void => setState('no_wallet')}
              />
            ) : null}

            {(state === 'waiting' || state === 'scanned') && request ? (
              <ScanArea
                request={request}
                scanned={state === 'scanned'}
                isMobile={isMobile}
                timeLeft={formatCountdown(secondsLeft(request.expiresAt, now))}
                onCancel={reset}
              />
            ) : null}

            {state === 'approved' ? (
              <Outcome
                tone="success"
                title={
                  verifiedName
                    ? t.approvedTitle(verifiedName)
                    : t.approvedTitleNoName
                }
                body={t.approvedBody}
              >
                <GradientButton className={GROWING_BUTTON} onClick={finish}>
                  {returnTo ? t.continueBack : t.backToProfile}
                </GradientButton>
              </Outcome>
            ) : null}

            {state === 'declined' ? (
              <Outcome
                tone="alert"
                title={t.declinedTitle}
                body={t.declinedBody}
              >
                <TryAgain
                  label={t.tryAgain}
                  onClick={start}
                  disabled={starting}
                />
              </Outcome>
            ) : null}

            {state === 'timed_out' ? (
              <Outcome
                tone="alert"
                title={t.timedOutTitle}
                body={t.timedOutBody}
              >
                <TryAgain
                  label={t.startAgain}
                  onClick={start}
                  disabled={starting}
                />
              </Outcome>
            ) : null}

            {state === 'no_wallet' ? (
              <Outcome
                tone="alert"
                title={t.noWalletTitle}
                body={t.noWalletBody}
              >
                <a
                  className={`ndi-hairline-btn border-bhutanndi-grid text-bhutanndi-body inline-flex items-center justify-center rounded-xl border px-5 ${GROWING_BUTTON}`}
                  href={walletStoreLinks.googlePlay}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t.googlePlay}
                </a>
                <a
                  className={`ndi-hairline-btn border-bhutanndi-grid text-bhutanndi-body inline-flex items-center justify-center rounded-xl border px-5 ${GROWING_BUTTON}`}
                  href={walletStoreLinks.appStore}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t.appStore}
                </a>
                <button
                  type="button"
                  className="text-bhutanndi-muted text-[13px] font-medium underline-offset-4 hover:underline"
                  onClick={reset}
                >
                  {t.haveItNow}
                </button>
              </Outcome>
            ) : null}

            {state === 'in_use' ? (
              <Outcome tone="alert" title={t.inUseTitle} body={t.inUseBody}>
                <HairlineButton className={GROWING_BUTTON} onClick={finish}>
                  {t.backToProfile}
                </HairlineButton>
              </Outcome>
            ) : null}

            {state === 'already_confirmed' ? (
              <Outcome
                tone="success"
                title={t.alreadyConfirmedTitle}
                body={t.alreadyConfirmedBody}
              >
                <GradientButton className={GROWING_BUTTON} onClick={finish}>
                  {returnTo ? t.continueBack : t.backToProfile}
                </GradientButton>
              </Outcome>
            ) : null}

            {state === 'role_account' ? (
              <Outcome
                tone="alert"
                title={t.roleAccountTitle}
                body={t.roleAccountBody}
              >
                <HairlineButton className={GROWING_BUTTON} onClick={finish}>
                  {t.backToProfile}
                </HairlineButton>
              </Outcome>
            ) : null}

            {state === 'unavailable' ? (
              <Outcome
                tone="alert"
                title={t.unavailableTitle}
                body={t.unavailableBody}
              >
                <TryAgain
                  label={t.tryAgain}
                  onClick={start}
                  disabled={starting}
                />
              </Outcome>
            ) : null}
          </div>
        </div>
      </Panel>
    </div>
  )
}
