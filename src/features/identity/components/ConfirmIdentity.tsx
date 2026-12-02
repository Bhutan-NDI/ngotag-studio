'use client'

import {
  type BlockedAction,
  CONFIRM_IDENTITY_PATH,
  type ConfirmIdentityState,
  type IdentityConfirmationTrip,
  type IdentityProfileFlags,
  RETURN_AFTER_SUCCESS_MS,
  TRIP_STORAGE_KEY,
  confirmIdentityHref,
  initialStateFor,
  parseTrip,
  stateFromError,
  stateFromReturnHint,
} from '@/features/identity/identityConfirmation'
import {
  BusyStatus,
  Outcome,
  PLAIN_LINK,
  PrimaryButton,
  SecondaryButton,
  StoreLinks,
} from './ConfirmIdentityParts'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  blockedActionLine,
  ndiSupportEmail,
  safetyLine,
  confirmIdentityText as t,
} from '@/features/identity/strings'
import {
  cancelIdentityConfirmation,
  completeIdentityConfirmation,
  getIdentityConfirmationStatus,
  startIdentityConfirmation,
} from '@/app/api/identityConfirmation'
import { dzongkhaBodyStack, dzongkhaFontVariable } from '@/lib/dzongkha-font'
import {
  isIdentityConfirmationMocked,
  mockProfileFlags,
} from '@/features/identity/mockIdentityConfirmation'

import { PageHeader } from '@/components/bhutanndi/ui/PageHeader'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import { apiStatusCodes } from '@/config/CommonConstant'
import { getUserProfile } from '@/app/api/Auth'
import { logoutUser } from '@/utils/session'
import { useAppSelector } from '@/lib/hooks'
import { useRouter } from 'next/navigation'

interface ConfirmIdentityProps {
  /** Where the person came from, to return to with the action ready for one more press. Checked by safeReturnTo. */
  returnTo?: string
  /** The blocked action, when they came from one (FLOW-ONB-02 E15). Absent from account settings. */
  action?: BlockedAction
  /** Back from the hosted page with an answer to exchange. */
  responseCode?: string
  /** Back from the hosted page with a reason. A hint only (HVP-DL DL-019). */
  returnError?: string
}

/* The trip lives in this tab's sessionStorage; storage can be blocked, so every access is guarded. */
function saveTrip(trip: IdentityConfirmationTrip): void {
  try {
    window.sessionStorage.setItem(TRIP_STORAGE_KEY, JSON.stringify(trip))
  } catch {
    /* Without it the return still works; it just goes back to Profile. */
  }
}

function takeTrip(): IdentityConfirmationTrip | undefined {
  try {
    const trip = parseTrip(window.sessionStorage.getItem(TRIP_STORAGE_KEY))
    window.sessionStorage.removeItem(TRIP_STORAGE_KEY)
    return trip
  } catch {
    return undefined
  }
}

/**
 * SCR-ONB-06 "Confirm your identity" (UX-EW-01 v0.26, ADR-001, UXD-61, UXD-62).
 *
 * One NDI wallet scan ties this account to one citizen. Studio explains what
 * is kept, then sends the person to the NDI Hosted Verification page, which
 * shows the QR code and the waiting, declined and expired states. The hosted
 * page sends them back here with a `response_code` or an `error`; Studio asks
 * the platform first whether the confirmation completed (DL-019), exchanges
 * the code, and shows the result. Never shows the citizenship ID or the
 * anchor: the platform sends neither, only the verified name.
 */
export default function ConfirmIdentity({
  returnTo,
  action,
  responseCode,
  returnError,
}: ConfirmIdentityProps): React.JSX.Element {
  const router = useRouter()
  const token = useAppSelector((state) => state.auth.token)
  const returned = Boolean(responseCode || returnError)

  const [state, setState] = useState<ConfirmIdentityState>(
    returned ? 'checking' : 'default',
  )
  const [flags, setFlags] = useState<IdentityProfileFlags | null>(null)
  const [verifiedName, setVerifiedName] = useState<string | undefined>()
  /* Whether the profile has said which state to start in (or can't say). */
  const [profileChecked, setProfileChecked] = useState(false)
  /* On a return, the blocked action comes from the trip saved before leaving. */
  const [origin, setOrigin] = useState<{
    returnTo?: string
    action?: BlockedAction
  }>({ returnTo, action })
  const handledReturn = useRef(false)

  const back = origin.returnTo ?? '/profile'
  const safety = origin.action ? safetyLine[origin.action] : undefined

  /* An anchored account, or a role account, is not offered the scan. */
  useEffect(() => {
    const settle = (profile: IdentityProfileFlags): void => {
      setFlags(profile)
      const initial = initialStateFor(profile)
      setState((current) => (current === 'default' ? initial : current))
    }
    if (isIdentityConfirmationMocked) {
      settle(mockProfileFlags())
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
          settle(response.data.data as IdentityProfileFlags)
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

  /*
   * Back from the hosted page. The code is single-use, so it is taken off the
   * address straight away (a reload must not exchange it twice). Then: has
   * this confirmation already completed? Only if not, exchange the code, or
   * read the returned reason as a hint (DL-019).
   */
  useEffect(() => {
    if (!returned || handledReturn.current) {
      return
    }
    handledReturn.current = true
    const trip = takeTrip()
    const from = { returnTo: trip?.returnTo, action: trip?.action }
    setOrigin(from)
    window.history.replaceState(
      null,
      '',
      confirmIdentityHref(from.returnTo, from.action),
    )

    const finish = async (): Promise<void> => {
      const status = await getIdentityConfirmationStatus().catch(
        () => undefined,
      )
      if (status?.completed) {
        setVerifiedName(status.verifiedName)
        setState('success')
        return
      }
      if (responseCode) {
        try {
          const completed = await completeIdentityConfirmation(responseCode)
          setVerifiedName(completed.verifiedName)
          setState('success')
        } catch (error) {
          setState(stateFromError(error))
        }
        return
      }
      /* No completion could be confirmed: a failed status check is service unavailable. */
      setState(
        status ? stateFromReturnHint(returnError) : 'service_unavailable',
      )
      /* The request may still be open on the hosted page; end it so it can't be answered later. */
      void cancelIdentityConfirmation().catch(() => undefined)
    }
    void finish()
  }, [returned, responseCode, returnError])

  const goBack = useCallback((): void => {
    router.push(back)
  }, [router, back])

  /* Confirm: the platform creates the request with this page as the return; then the hosted page. */
  const start = useCallback(async (): Promise<void> => {
    setState('starting')
    setVerifiedName(undefined)
    try {
      const redirectUri = `${window.location.origin}${CONFIRM_IDENTITY_PATH}`
      const started = await startIdentityConfirmation(redirectUri)
      saveTrip({ requestId: started.requestId, ...origin })
      window.location.assign(started.hostedPageUrl)
    } catch (error) {
      setState(stateFromError(error))
    }
  }, [origin])

  /* Success returns to the blocked action by itself after a short pause. */
  useEffect(() => {
    if (state !== 'success') {
      return
    }
    const timer = setTimeout(goBack, RETURN_AFTER_SUCCESS_MS)
    return (): void => clearTimeout(timer)
  }, [state, goBack])

  const starting = state === 'starting'
  const whoToAsk = flags?.isPlatformAdmin ? t.whoToAskAdmin : t.whoToAskOfficial
  const tryAgain = (
    <PrimaryButton onClick={start} disabled={starting}>
      {t.tryAgain}
    </PrimaryButton>
  )
  const notNow = <SecondaryButton onClick={goBack}>{t.notNow}</SecondaryButton>
  const contactSupport = (
    <a className={PLAIN_LINK} href={`mailto:${ndiSupportEmail}`}>
      {t.contactSupport}
    </a>
  )

  /* The plain error states: a heading, the spec line, the safety line, Try again and Not now. */
  const simpleError = ((): { heading: string; message: string } | null => {
    switch (state) {
      case 'declined':
        return { heading: t.statusHeading.declined, message: t.declined }
      case 'timed_out':
        return { heading: t.statusHeading.timedOut, message: t.timedOut }
      case 'cancelled':
        return { heading: t.statusHeading.cancelled, message: t.cancelled }
      case 'service_unavailable':
        return {
          heading: t.statusHeading.serviceUnavailable,
          message: t.serviceUnavailable,
        }
      default:
        return null
    }
  })()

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
        {origin.action ? (
          <p className="text-bhutanndi-strong m-0 text-[15px] leading-[1.6] font-semibold">
            {blockedActionLine[origin.action]}
          </p>
        ) : null}
        {state === 'default' || starting ? (
          <p className="text-bhutanndi-body m-0 max-w-[68ch] text-[14.5px] leading-[1.65]">
            {t.body}
          </p>
        ) : null}

        <div aria-live="polite" className="flex min-w-0 flex-col gap-4">
          {starting ? (
            <BusyStatus
              heading={t.statusHeading.starting}
              detail={t.startingDetail}
            />
          ) : null}

          {state === 'checking' ? (
            <BusyStatus
              heading={t.statusHeading.checking}
              detail={t.checkingDetail}
            />
          ) : null}

          {state === 'default' && profileChecked ? (
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-bhutanndi-strong m-0 basis-full text-[16px] font-semibold">
                {t.statusHeading.default}
              </p>
              <PrimaryButton onClick={start}>{t.confirm}</PrimaryButton>
              {notNow}
              <button
                type="button"
                className={PLAIN_LINK}
                onClick={(): void => setState('no_wallet')}
              >
                {t.noWalletLink}
              </button>
            </div>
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
              {origin.returnTo ? (
                <p className="text-bhutanndi-body m-0">{t.successReturning}</p>
              ) : null}
            </Outcome>
          ) : null}

          {simpleError ? (
            <Outcome
              tone="alert"
              heading={simpleError.heading}
              safety={safety}
              actions={
                <>
                  {tryAgain}
                  {notNow}
                </>
              }
            >
              <p className="m-0">{simpleError.message}</p>
            </Outcome>
          ) : null}

          {state === 'not_accepted' ? (
            <Outcome
              tone="alert"
              heading={t.statusHeading.notAccepted}
              safety={safety}
              actions={
                <>
                  {tryAgain}
                  {contactSupport}
                </>
              }
            >
              <p className="m-0">{t.notAccepted}</p>
            </Outcome>
          ) : null}

          {state === 'not_citizenship_id' ? (
            <Outcome
              tone="alert"
              heading={t.statusHeading.notCitizenshipId}
              safety={safety}
              actions={
                <>
                  {tryAgain}
                  {notNow}
                </>
              }
            >
              <p className="m-0">{t.notCitizenshipId}</p>
              <p className="text-bhutanndi-body m-0">{whoToAsk}</p>
            </Outcome>
          ) : null}

          {state === 'offline' ? (
            <Outcome
              tone="alert"
              heading={t.statusHeading.offline}
              safety={safety}
              actions={
                <>
                  <PrimaryButton onClick={start}>{t.retry}</PrimaryButton>
                  {notNow}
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
                  {notNow}
                </>
              }
            >
              <p className="m-0">{t.noWallet}</p>
              <p className="text-bhutanndi-body m-0">{whoToAsk}</p>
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
                  {contactSupport}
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
                  {origin.returnTo ? t.continue : t.backToProfile}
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
