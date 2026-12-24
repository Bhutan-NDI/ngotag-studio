'use client'

import { Icon } from '@/components/bhutanndi/ui/icons'
import type { InvitationPurpose } from './invitationContract'
import { LABEL_CLASS } from '@/components/bhutanndi/ui/formStyles'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import React from 'react'
import { invitationCopy } from '@/config/copy/invitations'

const copy = invitationCopy.invite

function Line({
  tick,
  children,
}: {
  tick: 'check' | 'close'
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <li className="text-bhutanndi-body flex items-start gap-2.5 text-[14px] leading-[1.55]">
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
    </li>
  )
}

/**
 * "What this invitation does": the consequence made legible before sending,
 * as a short list of what it does and doesn't give, whether a second
 * administrator must approve it, and how long it lasts.
 */
export function InviteSidePanel({
  organisation,
  purpose,
  needsApproval,
}: {
  organisation: string
  purpose: InvitationPurpose | ''
  needsApproval: boolean
}): React.JSX.Element {
  return (
    <Panel>
      <div className="relative z-[4] flex flex-col gap-4" aria-live="polite">
        <h2 className={`${LABEL_CLASS} m-0`}>{copy.summaryHeading}</h2>
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          <Line tick="check">
            {copy.doesRegister(organisation || copy.doesRegisterFallback)}
          </Line>
          {/* What it doesn't give depends on the purpose: none until one is chosen. */}
          {purpose ? (
            <Line tick="close">
              {purpose === 'FOUNDATIONAL_ISSUER'
                ? copy.doesNotIssue
                : copy.doesNotActFor}
            </Line>
          ) : null}
        </ul>
        {needsApproval ? (
          <p className="border-bhutanndi-grid text-bhutanndi-body m-0 rounded-xl border px-3.5 py-3 text-[13.5px] leading-[1.5]">
            {copy.approvalNotice}
          </p>
        ) : null}
        <p className="text-bhutanndi-faint m-0 text-[12.5px] leading-[1.5]">
          {copy.expiryNote}
        </p>
      </div>
    </Panel>
  )
}
