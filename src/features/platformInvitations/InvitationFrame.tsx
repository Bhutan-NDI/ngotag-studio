'use client'

import React, { type ReactNode } from 'react'

import { Icon } from '@/components/bhutanndi/ui/icons'
import { LABEL_CLASS } from '@/components/bhutanndi/ui/formStyles'
import { Panel } from '@/components/bhutanndi/ui/Panel'

/**
 * The centred card the invitee's screens sit in (SCR-INV-04, SCR-INV-05).
 * These pages render in BhutanndiBareShell, which supplies the logo header,
 * the footer and the scroll container.
 */
export function InvitationFrame({
  children,
}: {
  children: ReactNode
}): React.JSX.Element {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-8">
      <Panel className="w-full max-w-[520px]">
        <div className="relative z-[4] flex flex-col gap-5" aria-live="polite">
          {children}
        </div>
      </Panel>
    </div>
  )
}

export function FrameHeading({
  children,
}: {
  children: ReactNode
}): React.JSX.Element {
  return (
    <h1 className="text-bhutanndi-strong font-display m-0 text-center text-[24px] leading-[1.2] font-semibold tracking-[-0.02em]">
      {children}
    </h1>
  )
}

export function FrameText({
  children,
  tone = 'muted',
}: {
  children: ReactNode
  tone?: 'muted' | 'body' | 'danger'
}): React.JSX.Element {
  const className = {
    muted: 'text-bhutanndi-muted',
    body: 'text-bhutanndi-body',
    danger: '',
  }[tone]
  return (
    <p
      className={`${className} m-0 text-[14px] leading-[1.6]`}
      style={
        tone === 'danger'
          ? { color: 'var(--bhutanndi-text-danger)' }
          : undefined
      }
      role={tone === 'danger' ? 'alert' : undefined}
    >
      {children}
    </p>
  )
}

function Consequence({
  heading,
  tick,
  children,
}: {
  heading: string
  tick: 'check' | 'close'
  children: ReactNode
}): React.JSX.Element {
  return (
    <div className="flex flex-col gap-2">
      <span className={LABEL_CLASS}>{heading}</span>
      <p className="text-bhutanndi-body m-0 flex items-start gap-2.5 text-[14px] leading-[1.55]">
        <Icon
          name={tick}
          size={16}
          strokeWidth={2}
          className="mt-[3px] flex-none"
          style={{
            color:
              tick === 'check'
                ? 'var(--bhutanndi-accent)'
                : 'var(--bhutanndi-text-faint)',
          }}
        />
        <span>{children}</span>
      </p>
    </div>
  )
}

/**
 * What accepting does and doesn't do, in the prototype's bordered box: a tick
 * for what they gain, a cross for what they don't, and (when the inviter gave
 * one) why they are being invited.
 */
export function ConsequenceBox({
  doesHeading,
  does,
  doesNotHeading,
  doesNot,
  whyHeading,
  why,
}: {
  doesHeading: string
  does: string
  doesNotHeading: string
  doesNot: string
  whyHeading: string
  why?: string | null
}): React.JSX.Element {
  return (
    <div className="border-bhutanndi-grid flex flex-col gap-4 rounded-xl border bg-[var(--bhutanndi-fill-sunk)] px-4 py-4">
      <Consequence heading={doesHeading} tick="check">
        {does}
      </Consequence>
      <Consequence heading={doesNotHeading} tick="close">
        {doesNot}
      </Consequence>
      {why ? (
        <div className="flex flex-col gap-1.5">
          <span className={LABEL_CLASS}>{whyHeading}</span>
          <p className="text-bhutanndi-body m-0 text-[14px] leading-[1.55]">
            {why}
          </p>
        </div>
      ) : null}
    </div>
  )
}

/** An aside in the card: the account note, with the info mark. */
export function InfoNote({
  children,
}: {
  children: ReactNode
}): React.JSX.Element {
  return (
    <p className="border-bhutanndi-grid text-bhutanndi-body m-0 flex items-start gap-2.5 rounded-xl border bg-[var(--bhutanndi-fill-sunk)] px-4 py-3.5 text-[14px] leading-[1.55]">
      <Icon
        name="info"
        size={16}
        strokeWidth={1.8}
        className="text-bhutanndi-accent mt-[3px] flex-none"
      />
      <span>{children}</span>
    </p>
  )
}
