'use client'

import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import { Icon } from '@/components/bhutanndi/ui/icons'
import type { IdentityConfirmationRequest } from '@/features/identity/identityConfirmation'
import QRCode from 'react-qr-code'
import React from 'react'
import { dzongkhaDisplayStack } from '@/lib/dzongkha-font'
import { confirmIdentityText as t } from '@/features/identity/strings'

/** The pieces of "Confirm your identity". All text comes from ../strings. */

/* Buttons grow with their text (a Dzongkha label can wrap), never a fixed height. */
export const GROWING_BUTTON =
  'h-auto! min-h-12 py-3 text-center whitespace-normal'

function ItemList({
  heading,
  items,
  icon,
}: {
  heading: string
  items: readonly string[]
  icon: 'check' | 'close'
}): React.JSX.Element {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-bhutanndi-muted m-0 text-[12.5px] font-semibold tracking-[0.04em] uppercase">
        {heading}
      </h3>
      <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
        {items.map((item) => (
          <li
            key={item}
            className="text-bhutanndi-body flex items-start gap-2 text-[13.5px] leading-[1.55]"
          >
            <Icon
              name={icon}
              size={14}
              strokeWidth={2.2}
              className="mt-1 flex-none"
            />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** What is asked and what is kept: shown before and during the request (ADR-001 Transparency). */
export function RequestNotice(): React.JSX.Element {
  return (
    <div className="border-bhutanndi-grid flex flex-col gap-4 rounded-[12px] border p-5">
      <div className="flex items-start gap-3">
        <Icon
          name="shieldCheck"
          size={20}
          strokeWidth={1.8}
          className="text-bhutanndi-accent mt-0.5 flex-none"
        />
        <div className="flex flex-col gap-1.5">
          <h2
            className={`${dzongkhaDisplayStack} text-bhutanndi-strong m-0 text-[16px] leading-[1.4] font-semibold`}
          >
            {t.requestTitle}
          </h2>
          <p className="text-bhutanndi-body m-0 text-[14px] leading-[1.6]">
            {t.keptAndWhy}
          </p>
        </div>
      </div>
      <ItemList heading={t.sharingHeading} items={t.sharing} icon="check" />
      <ItemList
        heading={t.notSharingHeading}
        items={t.notSharing}
        icon="close"
      />
    </div>
  )
}

export function IntroActions({
  starting,
  onStart,
  onNoWallet,
}: {
  starting: boolean
  onStart: () => void
  onNoWallet: () => void
}): React.JSX.Element {
  return (
    <div className="flex flex-col items-start gap-3">
      <GradientButton
        className={GROWING_BUTTON}
        onClick={onStart}
        disabled={starting}
        aria-busy={starting}
      >
        {t.start}
      </GradientButton>
      <button
        type="button"
        className="text-bhutanndi-muted text-[13px] font-medium underline-offset-4 hover:underline"
        onClick={onNoWallet}
      >
        {t.noWalletLink}
      </button>
    </div>
  )
}

/** Phone: "Open Bhutan NDI Wallet" first, then the code. Web: the code. */
export function ScanArea({
  request,
  scanned,
  isMobile,
  timeLeft,
  onCancel,
}: {
  request: IdentityConfirmationRequest
  scanned: boolean
  isMobile: boolean
  timeLeft: string
  onCancel: () => void
}): React.JSX.Element {
  return (
    <div className="flex flex-col items-start gap-4">
      <h2
        className={`${dzongkhaDisplayStack} text-bhutanndi-strong m-0 text-[16px] font-semibold`}
      >
        {t.scanTitle}
      </h2>

      {isMobile && request.deepLinkURL ? (
        <>
          <a
            href={request.deepLinkURL}
            className={`ndi-sweepbtn inline-flex w-full items-center justify-center rounded-xl px-6 font-semibold ${GROWING_BUTTON}`}
            style={{
              background: 'var(--bhutanndi-grad-cta)',
              color: 'var(--bhutanndi-on-accent, #0b1f17)',
            }}
          >
            {t.openWallet}
          </a>
          <p className="text-bhutanndi-muted m-0 w-full text-center text-[12.5px] uppercase">
            {t.or}
          </p>
        </>
      ) : null}

      {scanned ? null : (
        <p className="text-bhutanndi-muted m-0 text-[13.5px] leading-[1.6]">
          {t.scanHint}
        </p>
      )}

      <div className="rounded-[12px] bg-white p-4">
        <QRCode
          value={request.proofRequestURL}
          size={196}
          aria-label={t.qrLabel}
          role="img"
        />
      </div>

      <p
        role="status"
        className="text-bhutanndi-body m-0 inline-flex items-center gap-2 text-[13.5px] leading-[1.6]"
      >
        <span
          aria-hidden="true"
          className="border-bhutanndi-grid h-3.5 w-3.5 flex-none animate-spin rounded-full border-2 border-t-[var(--bhutanndi-accent)]"
        />
        {scanned ? t.scanned : t.waitingForScan}
      </p>
      <p className="text-bhutanndi-muted m-0 text-[12.5px]">
        {t.timeLeft(timeLeft)}
      </p>

      <HairlineButton className={GROWING_BUTTON} onClick={onCancel}>
        {t.cancel}
      </HairlineButton>
    </div>
  )
}

export function Outcome({
  tone,
  title,
  body,
  children,
}: {
  tone: 'success' | 'alert'
  title: string
  body: string
  children?: React.ReactNode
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
          name={success ? 'check' : 'info'}
          size={18}
          strokeWidth={2.2}
          className={`mt-0.5 flex-none ${success ? 'text-bhutanndi-accent' : 'text-bhutanndi-muted'}`}
        />
        <div className="flex flex-col gap-1">
          <p
            className={`${dzongkhaDisplayStack} text-bhutanndi-strong m-0 text-[15px] leading-[1.45] font-semibold`}
          >
            {title}
          </p>
          <p className="text-bhutanndi-muted m-0 text-[13.5px] leading-[1.6]">
            {body}
          </p>
        </div>
      </div>
      {children ? (
        <div className="flex flex-wrap items-center gap-3">{children}</div>
      ) : null}
    </div>
  )
}

export function TryAgain({
  label,
  onClick,
  disabled,
}: {
  label: string
  onClick: () => void
  disabled: boolean
}): React.JSX.Element {
  return (
    <HairlineButton
      className={GROWING_BUTTON}
      onClick={onClick}
      disabled={disabled}
    >
      <Icon name="refresh" size={14} strokeWidth={2} />
      {label}
    </HairlineButton>
  )
}
