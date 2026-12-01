'use client'

import { FrameHeading, FrameText, InvitationFrame } from './InvitationFrame'
import React, { useEffect, useState } from 'react'

import { ADD_ORGANISATION_ROUTE } from '@/features/signup/AccountReadyCard'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import type { InviteeView } from './invitationContract'
import Loader from '@/components/Loader'
import { hardNavigate } from '@/utils/navigation'
import { invitationCopy } from '@/config/copy/invitations'
import { readMyInvitation } from './invitationApi'
import { useAppSelector } from '@/lib/hooks'
import { useParams } from 'next/navigation'

/** Where an accepted platform admin goes (SCR-INV-05 Kind A). */
export const ADMIN_CONSOLE_ROUTE = '/platform/invitations'

const copy = invitationCopy.accepted

/**
 * SCR-INV-05 — Invitation accepted. Lands the invitee with the right
 * expectations, which differ sharply by kind: an agency official has an
 * organisation to register next; a platform admin goes to the admin console.
 *
 * Both exits are full page loads, so the platform-admin role a Kind A
 * acceptance just granted is read afresh rather than from the cached profile.
 */
export function InvitationAcceptedView(): React.JSX.Element {
  const { id } = useParams<{ id: string }>()
  const token = useAppSelector((state) => state.auth.token)
  const [view, setView] = useState<InviteeView | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!token) {
      return
    }
    void readMyInvitation(id).then((result) => {
      if (result.ok) {
        setView(result.value)
      } else {
        setFailed(true)
      }
    })
  }, [id, token])

  if (failed) {
    return (
      <InvitationFrame>
        <FrameText tone="body">{invitationCopy.review.notCompleted}</FrameText>
        <GradientButton
          type="button"
          block
          onClick={() =>
            hardNavigate(`/organisation-invitations/${encodeURIComponent(id)}`)
          }
        >
          {invitationCopy.review.retry}
        </GradientButton>
      </InvitationFrame>
    )
  }

  if (!view) {
    return (
      <InvitationFrame>
        <Loader size={24} isExpand={false} />
      </InvitationFrame>
    )
  }

  if (view.kind === 'PLATFORM_ADMIN') {
    return (
      <InvitationFrame>
        <FrameHeading>{copy.headingAdmin}</FrameHeading>
        <FrameText>{copy.bodyAdmin}</FrameText>
        <GradientButton
          type="button"
          block
          onClick={() => hardNavigate(ADMIN_CONSOLE_ROUTE)}
        >
          {copy.goToAdminConsole}
        </GradientButton>
      </InvitationFrame>
    )
  }

  return (
    <InvitationFrame>
      <FrameHeading>
        {copy.headingOrganisation(view.orgName ?? '')}
      </FrameHeading>
      <FrameText>{copy.bodyOrganisation}</FrameText>
      <GradientButton
        type="button"
        block
        onClick={() => hardNavigate(ADD_ORGANISATION_ROUTE)}
      >
        {copy.registerOrganisation}
      </GradientButton>
    </InvitationFrame>
  )
}
