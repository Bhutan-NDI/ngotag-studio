'use client'

import {
  confirmIdentityText as t,
  walletStoreLinks,
} from '@/features/identity/strings'

import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import { Icon } from '@/components/bhutanndi/ui/icons'
import type { IdentityConfirmationRequest } from '@/features/identity/identityConfirmation'
import { NdiScanCard } from './NdiScanCard'
import React from 'react'
import { dzongkhaDisplayStack } from '@/lib/dzongkha-font'

/** The pieces of SCR-ONB-06. All text comes from ../strings. */

/* Buttons grow with their text (a Dzongkha label can wrap), never a fixed height (UX-EW-01 §2.4). */
export const GROWING_BUTTON =
  'h-auto! min-h-12 py-3 text-center whitespace-normal'

/* At least 44 × 44 px, like every consequential control (UX-EW-01 §2.3). */
export const PLAIN_LINK =
  'text-bhutanndi-muted inline-flex min-h-11 items-center text-[13.5px] font-medium underline-offset-4 hover:underline'

export function PrimaryButton({
  children,
  onClick,
  disabled,
}: {
  children: React.ReactNode
  onClick: () => void
  disabled?: boolean
}): React.JSX.Element {
  return (
    <GradientButton
      className={GROWING_BUTTON}
      onClick={onClick}
      disabled={disabled}
      aria-busy={disabled}
    >
      {children}
    </GradientButton>
  )
}

export function SecondaryButton({
  children,
  onClick,
  disabled,
}: {
  children: React.ReactNode
  onClick: () => void
  disabled?: boolean
}): React.JSX.Element {
  return (
    <HairlineButton
      className={GROWING_BUTTON}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </HairlineButton>
  )
}

type ScanStage = 'waiting_scan' | 'waiting_answer' | 'checking'

function ShareItems({
  items,
  icon,
  muted,
}: {
  items: readonly string[]
  icon: 'arrowRight' | 'close'
  muted?: boolean
}): React.JSX.Element {
  return (
    <ul className="m-0 mt-2.5 flex list-none flex-col gap-2 p-0">
      {items.map((item) => (
        <li
          key={item}
          className={`flex items-start gap-2.5 text-[14.5px] leading-[1.5] ${
            muted ? 'text-bhutanndi-muted' : 'text-bhutanndi-body'
          }`}
        >
          <Icon
            name={icon}
            size={14}
            strokeWidth={2}
            className="text-bhutanndi-faint mt-[4px] flex-none"
          />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  )
}

/** What is asked and what is never shared, before the person approves (ADR-001 Transparency). */
function ShareList(): React.JSX.Element {
  return (
    <div className="border-bhutanndi-grid rounded-[12px] border px-4 py-3.5">
      <p className="text-bhutanndi-muted m-0 font-mono text-[11px] tracking-[0.16em] uppercase">
        {t.sharingHeading}
      </p>
      <ShareItems items={t.sharing} icon="arrowRight" />
      <p className="text-bhutanndi-muted m-0 mt-4 font-mono text-[11px] tracking-[0.16em] uppercase">
        {t.notSharingHeading}
      </p>
      <ShareItems items={t.notSharing} icon="close" muted />
      <p className="text-bhutanndi-muted m-0 mt-3 text-[13px] leading-[1.6]">
        {t.walletNeverReceives}
      </p>
    </div>
  )
}

/** Where the request stands, announced as it changes. */
function StatusBox({
  stage,
  sameDevice,
  timeLeft,
}: {
  stage: ScanStage
  sameDevice: boolean
  /** "4:32", while the wallet can still answer. */
  timeLeft?: string
}): React.JSX.Element {
  const copy =
    stage === 'waiting_scan'
      ? sameDevice
        ? t.status.waitingScanSameDevice
        : t.status.waitingScan
      : stage === 'waiting_answer'
        ? t.status.waitingAnswer
        : t.status.checking
  return (
    <div
      role="status"
      aria-live="polite"
      className="border-bhutanndi-grid flex items-start gap-3 rounded-[12px] border px-4 py-3.5"
      style={{ background: 'var(--bhutanndi-surface-sunken)' }}
    >
      {stage === 'waiting_scan' ? (
        <Icon
          name="info"
          size={16}
          strokeWidth={2}
          className="text-bhutanndi-muted mt-0.5 flex-none"
        />
      ) : (
        <Icon
          name="refresh"
          size={16}
          strokeWidth={2}
          className="text-bhutanndi-accent mt-0.5 flex-none animate-spin motion-reduce:animate-none"
        />
      )}
      <div className="flex min-w-0 flex-col gap-0.5">
        <p
          className={`${dzongkhaDisplayStack} text-bhutanndi-strong m-0 text-[14.5px] leading-[1.45] font-semibold`}
        >
          {copy.label}
        </p>
        <p className="text-bhutanndi-muted m-0 text-[13.5px] leading-[1.55]">
          {copy.detail}
        </p>
        {timeLeft && stage !== 'checking' ? (
          <p className="text-bhutanndi-faint m-0 text-[12.5px] leading-[1.5] tabular-nums">
            {t.timeLeft(timeLeft)}
          </p>
        ) : null}
      </div>
    </div>
  )
}

/** Before the QR code is ready: the request is on its way to Bhutan NDI. */
export function StartingStatus(): React.JSX.Element {
  return (
    <div
      role="status"
      aria-live="polite"
      className="border-bhutanndi-grid flex items-start gap-3 rounded-[12px] border px-4 py-3.5"
      style={{ background: 'var(--bhutanndi-surface-sunken)' }}
    >
      <Icon
        name="refresh"
        size={16}
        strokeWidth={2}
        className="text-bhutanndi-accent mt-0.5 flex-none animate-spin motion-reduce:animate-none"
      />
      <div className="flex min-w-0 flex-col gap-0.5">
        <p
          className={`${dzongkhaDisplayStack} text-bhutanndi-strong m-0 text-[14.5px] leading-[1.45] font-semibold`}
        >
          {t.statusHeading.starting}
        </p>
        <p className="text-bhutanndi-muted m-0 text-[13.5px] leading-[1.55]">
          {t.startingDetail}
        </p>
      </div>
    </div>
  )
}

/** Mock data only: moves the request on now, standing in for the phone. */
function MockPanel({
  stage,
  onSimulate,
}: {
  stage: ScanStage
  onSimulate: () => void
}): React.JSX.Element | null {
  if (stage === 'checking') {
    return null
  }
  const scanning = stage === 'waiting_scan'
  return (
    <div
      className="flex flex-col gap-3 rounded-[12px] border border-dashed px-4 py-3.5"
      style={{ borderColor: 'var(--bhutanndi-border-divider)' }}
    >
      <p className="text-bhutanndi-muted m-0 flex items-center gap-2 font-mono text-[11px] tracking-[0.14em] uppercase">
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 flex-none rounded-full bg-amber-400"
        />
        {scanning ? t.mockPanel.label : t.mockPanel.labelAnswer}
      </p>
      <div>
        <button
          type="button"
          onClick={onSimulate}
          className="ndi-hairline-btn text-bhutanndi-body inline-flex min-h-11 items-center gap-2 rounded-[10px] px-3.5 text-[14px] font-medium"
        >
          <Icon name={scanning ? 'link' : 'check'} size={15} strokeWidth={2} />
          {scanning ? t.mockPanel.scan : t.mockPanel.approve}
        </button>
      </div>
    </div>
  )
}

/**
 * Waiting to be scanned, waiting for your answer and checking: the NDI scan
 * card on the left (on the same device, the deep link instead, as on
 * SCR-ORG-03); on the right who is asking, what is shared, where it stands and
 * Cancel.
 */
export function ScanArea({
  request,
  stage,
  sameDevice,
  mock,
  timeLeft,
  onSimulate,
  onCancel,
}: {
  request: IdentityConfirmationRequest
  stage: ScanStage
  sameDevice: boolean
  /** "4:32" until the request expires. */
  timeLeft?: string
  /** Mock data: the card says the code does not work, and the mock panel shows. */
  mock?: boolean
  onSimulate?: () => void
  onCancel: () => void
}): React.JSX.Element {
  const useDeepLink = sameDevice && Boolean(request.deepLinkURL)
  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)]">
      {useDeepLink ? (
        <div
          className="border-bhutanndi-grid flex flex-col items-center gap-4 rounded-[28px] border px-5 py-7 text-center"
          style={{ background: 'var(--bhutanndi-surface-sunken)' }}
        >
          <p className="text-bhutanndi-body m-0 text-[14px] leading-[1.6]">
            {t.waitingScanSameDevice(t.askingParty)}
          </p>
          <a
            href={request.deepLinkURL}
            className={`ndi-sweepbtn font-display inline-flex w-full items-center justify-center rounded-xl px-6 font-semibold ${GROWING_BUTTON}`}
            style={{ background: 'var(--bhutanndi-grad-cta)' }}
          >
            {t.openWallet}
          </a>
        </div>
      ) : (
        <NdiScanCard
          proofRequestURL={request.proofRequestURL}
          mock={mock}
          dimmed={stage !== 'waiting_scan'}
        />
      )}

      <div className="flex min-w-0 flex-col gap-5">
        <div className="flex flex-col gap-1">
          <h2
            className={`${dzongkhaDisplayStack} text-bhutanndi-strong m-0 text-[17px] leading-[1.35] font-semibold`}
          >
            {t.requestTitle}
          </h2>
          <p className="text-bhutanndi-muted m-0 text-[14.5px] leading-[1.6]">
            {t.requestPurpose}
          </p>
        </div>
        <ShareList />
        <StatusBox stage={stage} sameDevice={useDeepLink} timeLeft={timeLeft} />
        {mock && onSimulate ? (
          <MockPanel stage={stage} onSimulate={onSimulate} />
        ) : null}
        {stage === 'checking' ? null : (
          <div>
            <button type="button" className={PLAIN_LINK} onClick={onCancel}>
              {t.cancel}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

/** An outcome: its message, the safety line for the blocked action, and its actions. */
export function Outcome({
  tone,
  heading,
  children,
  safety,
  actions,
}: {
  tone: 'success' | 'alert'
  /** The state, at a glance: "Declined in the wallet", "Timed out", … */
  heading: string
  children: React.ReactNode
  safety?: string
  actions?: React.ReactNode
}): React.JSX.Element {
  const success = tone === 'success'
  return (
    <div
      role={success ? 'status' : 'alert'}
      className="border-bhutanndi-grid flex flex-col gap-3 rounded-[12px] border px-4 py-4"
      style={success ? { background: 'var(--bhutanndi-mint-08)' } : undefined}
    >
      <div className="flex items-start gap-3">
        <Icon
          name={success ? 'check' : 'shieldAlert'}
          size={18}
          strokeWidth={2.2}
          className={`mt-0.5 flex-none ${success ? 'text-bhutanndi-accent' : 'text-bhutanndi-muted'}`}
        />
        <div
          className={`${dzongkhaDisplayStack} text-bhutanndi-strong flex flex-col gap-1.5 text-[14.5px] leading-[1.55]`}
        >
          <h2
            className={`m-0 text-[16px] leading-[1.4] font-semibold ${
              success ? 'text-bhutanndi-accent' : 'text-bhutanndi-strong'
            }`}
          >
            {heading}
          </h2>
          {children}
          {safety ? (
            <p className="text-bhutanndi-body m-0 font-semibold">{safety}</p>
          ) : null}
        </div>
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-3">{actions}</div>
      ) : null}
    </div>
  )
}

/** Where to get the NDI wallet app (SCR-ONB-06 No wallet). */
export function StoreLinks(): React.JSX.Element {
  return (
    <p className="text-bhutanndi-body m-0 flex flex-wrap items-center gap-x-3 gap-y-1">
      <span>{t.getTheApp}</span>
      <a
        className={PLAIN_LINK}
        href={walletStoreLinks.googlePlay}
        target="_blank"
        rel="noopener noreferrer"
      >
        {t.googlePlay}
      </a>
      <a
        className={PLAIN_LINK}
        href={walletStoreLinks.appStore}
        target="_blank"
        rel="noopener noreferrer"
      >
        {t.appStore}
      </a>
    </p>
  )
}
