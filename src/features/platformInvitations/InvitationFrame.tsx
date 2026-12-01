'use client'

import React, { type ReactNode } from 'react'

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
    <h1 className="text-bhutanndi-strong font-display m-0 text-[24px] leading-[1.2] font-semibold tracking-[-0.02em]">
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
