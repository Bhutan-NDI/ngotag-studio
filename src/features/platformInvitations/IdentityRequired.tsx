'use client'

import {
  CONFIRM_IDENTITY_ROUTE,
  type IdentityAction,
  identityPrompt,
} from './invitationMessages'

import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { Icon } from '@/components/bhutanndi/ui/icons'
import React from 'react'
import { hardNavigate } from '@/utils/navigation'
import { invitationCopy } from '@/config/copy/invitations'
import { usePathname } from 'next/navigation'

/**
 * FLOW-ONB-02 E15: the account must be anchored before this action. Names
 * the action it unlocks, so it reads as a step rather than a refusal, and
 * always carries the safety line for the blocked action (UX-EW-01
 * SCR-ONB-06). The scan itself is SCR-ONB-06, a separate screen.
 */
export function IdentityRequired({
  action,
}: {
  action: IdentityAction
}): React.JSX.Element {
  const pathname = usePathname() ?? '/'
  const { message, safety } = identityPrompt(action)

  return (
    <div
      role="status"
      className="border-bhutanndi-grid relative z-[4] flex flex-col gap-3 rounded-xl border bg-[var(--bhutanndi-fill-sunk)] px-4 py-3.5 text-[13.5px] leading-[1.55]"
    >
      <p className="text-bhutanndi-strong m-0 flex items-start gap-2.5 font-medium">
        <Icon
          name="shieldCheck"
          size={16}
          strokeWidth={2}
          className="text-bhutanndi-accent mt-0.5 flex-none"
        />
        <span>{message}</span>
      </p>
      <p className="text-bhutanndi-muted m-0">{safety}</p>
      {CONFIRM_IDENTITY_ROUTE ? (
        <GradientButton
          type="button"
          className="self-start"
          onClick={() =>
            hardNavigate(
              `${CONFIRM_IDENTITY_ROUTE}?returnTo=${encodeURIComponent(pathname)}`,
            )
          }
        >
          {invitationCopy.identity.confirm}
        </GradientButton>
      ) : (
        <p className="text-bhutanndi-faint m-0 text-[12.5px]">
          {invitationCopy.identity.comingSoon}
        </p>
      )}
    </div>
  )
}
