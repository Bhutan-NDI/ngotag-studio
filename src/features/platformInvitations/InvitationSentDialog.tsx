'use client'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import React from 'react'
import { invitationCopy } from '@/config/copy/invitations'

const copy = invitationCopy.invite

export interface SentOutcome {
  tone: 'success' | 'danger'
  title: string
  message: string
}

/**
 * The pop-up that says what happened to the invitation just sent: sent,
 * waiting for a second administrator, not delivered, or already open. It is
 * a pop-up rather than a banner because the form is long, so a banner at the
 * top is scrolled out of sight and the admin can't tell whether anything was
 * sent.
 */
export function InvitationSentDialog({
  outcome,
  onClose,
  onInviteAnother,
  onGoToPending,
}: {
  outcome: SentOutcome | null
  onClose: () => void
  onInviteAnother: () => void
  onGoToPending: () => void
}): React.JSX.Element {
  return (
    <Dialog
      open={outcome !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
    >
      {/* The Studio header and sidebar sit at z-60 and z-55, above a dialog's
          default z-50, which hid the left of the pop-up behind the sidebar. */}
      <DialogContent className="z-[70]" overlayClassName="z-[70]">
        <DialogHeader>
          <DialogTitle
            style={
              outcome?.tone === 'danger'
                ? { color: 'var(--bhutanndi-text-danger)' }
                : undefined
            }
          >
            {outcome?.title}
          </DialogTitle>
          <DialogDescription>{outcome?.message}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <HairlineButton type="button" onClick={onInviteAnother}>
            {copy.inviteAnother}
          </HairlineButton>
          <GradientButton type="button" onClick={onGoToPending}>
            {copy.goToPending}
          </GradientButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
