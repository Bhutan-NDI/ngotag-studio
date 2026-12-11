'use client'

import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import { Icon } from '@/components/bhutanndi/ui/icons'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import React from 'react'
import type { SentOutcome } from './invitationContract'
import { invitationCopy } from '@/config/copy/invitations'

const copy = invitationCopy.invite

interface InviteResultCardProps {
  outcome: SentOutcome
  email: string
  onSeeInvitations: () => void
  onOpenApprovals: () => void
  onInviteAnother: () => void
}

/**
 * What happened to the invitation just sent. It takes the place of the form
 * (the prototype's result card), so nothing is left on screen that could send
 * the same invitation a second time.
 */
export function InviteResultCard({
  outcome,
  email,
  onSeeInvitations,
  onOpenApprovals,
  onInviteAnother,
}: InviteResultCardProps): React.JSX.Element {
  const queued = outcome.state === 'queued'
  const failed = outcome.tone === 'danger'
  return (
    <Panel>
      <div
        className="relative z-[4] flex flex-col gap-5"
        role="status"
        aria-live="polite"
      >
        <div className="flex items-start gap-3.5">
          <span
            className="mt-0.5 flex size-8 flex-none items-center justify-center rounded-full border"
            style={{
              color: failed
                ? 'var(--bhutanndi-text-danger)'
                : 'var(--bhutanndi-accent)',
              borderColor: 'currentColor',
            }}
          >
            <Icon name={failed ? 'shieldAlert' : 'check'} size={16} />
          </span>
          <div className="flex flex-col gap-1.5">
            <h2
              className="font-display text-bhutanndi-strong m-0 text-[18px] font-semibold"
              style={
                failed ? { color: 'var(--bhutanndi-text-danger)' } : undefined
              }
            >
              {outcome.title}
            </h2>
            <p className="text-bhutanndi-body m-0 max-w-[60ch] text-[14px] leading-[1.6]">
              {queued ? copy.queuedMessage(email) : outcome.message}
            </p>
            {outcome.note ? (
              <p className="text-bhutanndi-body m-0 max-w-[60ch] text-[14px] leading-[1.6] font-medium">
                {outcome.note}
              </p>
            ) : null}
          </div>
        </div>
        <div className="flex flex-col gap-3 min-[561px]:flex-row">
          <GradientButton type="button" onClick={onSeeInvitations}>
            {copy.seeInvitations}
            <Icon name="arrowRight" size={15} />
          </GradientButton>
          {queued ? (
            <HairlineButton type="button" onClick={onOpenApprovals}>
              {copy.openApprovals}
            </HairlineButton>
          ) : (
            <HairlineButton type="button" onClick={onInviteAnother}>
              {copy.inviteAnother}
            </HairlineButton>
          )}
        </div>
      </div>
    </Panel>
  )
}
