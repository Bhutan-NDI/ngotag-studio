'use client'

import type {
  BlockedAction,
  ConfirmIdentityState,
} from '@/features/identity/identityConfirmation'
import {
  BusyStatus,
  Outcome,
  PLAIN_LINK,
  PrimaryButton,
  SecondaryButton,
  StoreLinks,
} from './ConfirmIdentityParts'
import {
  type HostedReturn,
  useConfirmIdentityFlow,
} from './useConfirmIdentityFlow'
import {
  blockedActionLine,
  ndiSupportEmail,
  safetyLine,
  confirmIdentityText as t,
} from '@/features/identity/strings'
import { dzongkhaBodyStack, dzongkhaFontVariable } from '@/lib/dzongkha-font'

import { PageHeader } from '@/components/bhutanndi/ui/PageHeader'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import React from 'react'
import { logoutUser } from '@/utils/session'

interface ConfirmIdentityProps {
  /** Where the person came from, to return to with the action ready to retry. Checked by safeReturnTo. */
  returnTo?: string
  /** The blocked action, when they came from one (FLOW-ONB-02 E15). Absent from account settings. */
  action?: BlockedAction
  /** Set on /profile/confirm-identity/return, back from the NDI Hosted Verification page. */
  returned?: HostedReturn
}

/** Outcomes that end in "Try again" and "Not now": their heading and message. */
function tryAgainOutcome(
  state: ConfirmIdentityState,
): { heading: string; message: string } | undefined {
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
    case 'too_many':
      return { heading: t.statusHeading.tooMany, message: t.tooMany }
    case 'lost':
      return { heading: t.statusHeading.lost, message: t.lost }
    default:
      return undefined
  }
}

/**
 * SCR-ONB-06 "Confirm your identity" (UX-EW-01 v0.26, ADR-001, UXD-61).
 *
 * One NDI wallet answer ties this account to one citizen. The request goes
 * through the NDI Hosted Verification page, which shows the QR code or deep
 * link and the waiting states; this screen is the Default before it and the
 * outcome after it. Reached inline from an action that needs it (`returnTo` and
 * `action`), and from account settings. It says what is kept before the person
 * approves, and never shows the citizenship ID or the anchor: the platform
 * sends neither, only the verified name once confirmed.
 */
export default function ConfirmIdentity(
  props: ConfirmIdentityProps,
): React.JSX.Element {
  const {
    state,
    verifiedName,
    returnTo,
    action,
    ready,
    stalled,
    isPlatformAdmin,
    showNoWallet,
    backToDefault,
    start,
    retry,
    checkAgain,
    goBack,
  } = useConfirmIdentityFlow(props)
  const safety = action ? safetyLine[action] : undefined
  const busy = state === 'starting'
  const tryAgain = tryAgainOutcome(state)

  const tryAgainActions = (
    <>
      <PrimaryButton onClick={start} disabled={busy}>
        {t.tryAgain}
      </PrimaryButton>
      <SecondaryButton onClick={goBack}>{t.notNow}</SecondaryButton>
    </>
  )
  const notNow = <SecondaryButton onClick={goBack}>{t.notNow}</SecondaryButton>
  const whoToAsk = (
    <p className="text-bhutanndi-body m-0">
      {isPlatformAdmin ? t.whoToAskAdmin : t.whoToAskOfficial}
    </p>
  )
  const supportLink = (
    <a className={PLAIN_LINK} href={`mailto:${ndiSupportEmail}`}>
      {t.contactSupport}
    </a>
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
          {state === 'default' && ready ? (
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-bhutanndi-strong m-0 basis-full text-[16px] font-semibold">
                {t.statusHeading.default}
              </p>
              <PrimaryButton onClick={start}>{t.confirm}</PrimaryButton>
              {notNow}
              <button
                type="button"
                className={PLAIN_LINK}
                onClick={showNoWallet}
              >
                {t.noWalletLink}
              </button>
            </div>
          ) : null}

          {state === 'starting' ? (
            <BusyStatus
              heading={t.statusHeading.starting}
              detail={t.startingDetail}
            />
          ) : null}

          {state === 'checking' ? (
            <div className="flex flex-col gap-3">
              <BusyStatus
                heading={t.statusHeading.checking}
                detail={t.checking}
              />
              {stalled ? (
                <div>
                  <SecondaryButton onClick={checkAgain}>
                    {t.checkAgain}
                  </SecondaryButton>
                </div>
              ) : null}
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
            </Outcome>
          ) : null}

          {tryAgain ? (
            <Outcome
              tone="alert"
              heading={tryAgain.heading}
              safety={safety}
              actions={tryAgainActions}
            >
              <p className="m-0">{tryAgain.message}</p>
            </Outcome>
          ) : null}

          {state === 'not_citizenship_id' ? (
            <Outcome
              tone="alert"
              heading={t.statusHeading.notCitizenshipId}
              safety={safety}
              actions={tryAgainActions}
            >
              <p className="m-0">{t.notCitizenshipId}</p>
              {whoToAsk}
            </Outcome>
          ) : null}

          {state === 'no_wallet' ? (
            <Outcome
              tone="alert"
              heading={t.statusHeading.noWallet}
              safety={safety}
              actions={
                <>
                  <PrimaryButton onClick={backToDefault}>
                    {t.haveItNow}
                  </PrimaryButton>
                  {notNow}
                </>
              }
            >
              <p className="m-0">{t.noWallet}</p>
              {whoToAsk}
              <StoreLinks />
            </Outcome>
          ) : null}

          {state === 'not_accepted' ? (
            <Outcome
              tone="alert"
              heading={t.statusHeading.notAccepted}
              safety={safety}
              actions={
                <>
                  <PrimaryButton onClick={start} disabled={busy}>
                    {t.tryAgain}
                  </PrimaryButton>
                  {supportLink}
                </>
              }
            >
              <p className="m-0">{t.notAccepted}</p>
            </Outcome>
          ) : null}

          {state === 'offline' ? (
            <Outcome
              tone="alert"
              heading={t.statusHeading.offline}
              safety={safety}
              actions={
                <>
                  <PrimaryButton onClick={retry}>{t.tryAgain}</PrimaryButton>
                  {notNow}
                </>
              }
            >
              <p className="m-0">{t.offline}</p>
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
                  {supportLink}
                  {notNow}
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
