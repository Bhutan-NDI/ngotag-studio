'use client'

import { FrameHeading, FrameText, InvitationFrame } from './InvitationFrame'
import { type InviteeView, inviteeStateOf } from './invitationContract'
import React, { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'

import { ADD_ORGANISATION_ROUTE } from '@/features/signup/AccountReadyCard'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import Loader from '@/components/Loader'
import { hardNavigate } from '@/utils/navigation'
import { invitationCopy } from '@/config/copy/invitations'
import { invitedRegistrationOf } from '@/features/organization/invitedRegistration'
import { logoutUser } from '@/utils/session'
import { readMyInvitation } from './invitationApi'
import { useAppSelector } from '@/lib/hooks'
import { useSession } from 'next-auth/react'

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
  const router = useRouter()
  const { status } = useSession()
  const token = useAppSelector((state) => state.auth.token)
  const [view, setView] = useState<InviteeView | null>(null)
  const [failed, setFailed] = useState(false)

  const invitationPath = `/organisation-invitations/${encodeURIComponent(id)}`

  useEffect(() => {
    if (!token) {
      return
    }
    void readMyInvitation(id).then((result) => {
      if (!result.ok) {
        setFailed(true)
        return
      }
      // "You're in" is only true of an accepted invitation. For any other the
      // invitation's own screen says where it stands.
      if (inviteeStateOf(result.value.status) !== 'accepted') {
        router.replace(invitationPath)
        return
      }
      setView(result.value)
    })
  }, [id, token, router, invitationPath])

  if (status === 'unauthenticated') {
    return (
      <InvitationFrame>
        <FrameText tone="body">{invitationCopy.errors.signedOut}</FrameText>
        <GradientButton
          type="button"
          block
          onClick={() =>
            hardNavigate(
              `/sign-in?redirectTo=${encodeURIComponent(`${invitationPath}/accepted`)}`,
            )
          }
        >
          {invitationCopy.review.signIn}
        </GradientButton>
      </InvitationFrame>
    )
  }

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
        <HairlineButton type="button" block onClick={() => void logoutUser()}>
          {copy.signOut}
        </HairlineButton>
      </InvitationFrame>
    )
  }

  // The id is what lets the official register and links the organisation to the
  // designation; without it the platform treats them as anyone else.
  const invited = invitedRegistrationOf(view)
  const registerRoute = invited
    ? `${ADD_ORGANISATION_ROUTE}?invitationId=${encodeURIComponent(invited.invitationId)}`
    : ADD_ORGANISATION_ROUTE

  return (
    <InvitationFrame>
      <FrameHeading>
        {copy.headingOrganisation(view.orgName ?? '')}
      </FrameHeading>
      <FrameText>{copy.bodyOrganisation}</FrameText>
      <GradientButton
        type="button"
        block
        onClick={() => hardNavigate(registerRoute)}
      >
        {invited?.registeredOrgId
          ? copy.continueRegistration
          : copy.registerOrganisation}
      </GradientButton>
      <HairlineButton type="button" block onClick={() => void logoutUser()}>
        {copy.signOut}
      </HairlineButton>
    </InvitationFrame>
  )
}
