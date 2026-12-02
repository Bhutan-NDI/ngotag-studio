'use client'

import {
  confirmIdentityText as t,
  walletStoreLinks,
} from '@/features/identity/strings'

import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import { Icon } from '@/components/bhutanndi/ui/icons'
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

/** A step in progress: preparing the request, or checking the answer. Announced to assistive technology. */
export function BusyStatus({
  heading,
  detail,
}: {
  heading: string
  detail: string
}): React.JSX.Element {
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
          {heading}
        </p>
        <p className="text-bhutanndi-muted m-0 text-[13.5px] leading-[1.55]">
          {detail}
        </p>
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
