'use client'

import {
  ConsequenceBox,
  FrameHeading,
  FrameText,
  InfoNote,
  InvitationFrame,
} from './InvitationFrame'
import {
  type InvitationProblem,
  type InviteeState,
  type InviteeView,
  classifyInvitationFailure,
  daysLeft,
  inviteeStateOf,
} from './invitationContract'
import React, { useCallback, useEffect, useState } from 'react'
import { emailFromLink, withEmail } from '@/features/signup/emailFromLink'
import { readMyInvitation, respondToInvitation } from './invitationApi'
import { useParams, useRouter } from 'next/navigation'

import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import { Icon } from '@/components/bhutanndi/ui/icons'
import { IdentityRequired } from './IdentityRequired'
import Loader from '@/components/Loader'
import { SUPPORT_ROUTE } from '@/config/copy/onboarding'
import { hardNavigate } from '@/utils/navigation'
import { invitationCopy } from '@/config/copy/invitations'
import { logoutUser } from '@/utils/session'
import { useAppSelector } from '@/lib/hooks'
import { usePlatformAccount } from './usePlatformAccount'
import { useSession } from 'next-auth/react'

const copy = invitationCopy.review

type Screen =
  | { kind: 'loading' }
  | { kind: 'signedOut' }
  | { kind: 'invitation'; view: InviteeView; state: InviteeState }
  | { kind: 'problem'; problem: InvitationProblem; view?: InviteeView }

/** Who invited them, as the invitee should read it: a person, or root (UXD-56). */
export const inviterName = (view: InviteeView): string =>
  view.invitedBy ?? invitationCopy.rootInviterName

const organisationName = (view: InviteeView): string => {
  if (view.kind === 'PLATFORM_ADMIN') {
    return invitationCopy.adminOrganisation
  }
  return view.orgName ?? ''
}

const formatDate = (iso: string | null): string | null => {
  if (!iso) {
    return null
  }
  const date = new Date(iso)
  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
}

/** An invitation that can no longer be acted on, by why. */
function ClosedState({
  view,
  state,
  id,
}: {
  view: InviteeView
  state: InviteeState
  id: string
}): React.JSX.Element {
  const router = useRouter()
  const isAdmin = view.kind === 'PLATFORM_ADMIN'

  switch (state) {
    case 'accepted':
      return (
        <>
          <FrameText tone="body">{copy.alreadyAccepted}</FrameText>
          <GradientButton
            type="button"
            block
            onClick={() =>
              router.push(
                `/organisation-invitations/${encodeURIComponent(id)}/accepted`,
              )
            }
          >
            {copy.goOn}
          </GradientButton>
        </>
      )
    case 'declined':
      return (
        <>
          <FrameText tone="body">{copy.declined}</FrameText>
          <HairlineButton type="button" block onClick={() => void logoutUser()}>
            {copy.signOut}
          </HairlineButton>
        </>
      )
    case 'expired':
      return (
        <FrameText tone="body">
          {view.invitedBy ? copy.expired(view.invitedBy) : copy.expiredRoot}
        </FrameText>
      )
    case 'void':
      return (
        <FrameText tone="body">
          {isAdmin || !view.orgName ? copy.voidAdmin : copy.void(view.orgName)}
        </FrameText>
      )
    default:
      return <FrameText tone="body">{copy.revoked}</FrameText>
  }
}

/**
 * E18: the signed-in address isn't verified. Not a dead end: they can sign in
 * as someone else, or ask support. A "resend verification email" button waits
 * until the platform says how an existing, unverified account gets a fresh
 * mail: the sign-up route refuses a second one, and its link leads into
 * set-password rather than back to this invitation.
 */
function EmailNotVerified(): React.JSX.Element {
  return (
    <>
      <FrameText tone="body">{copy.emailNotVerified}</FrameText>
      <FrameText>{copy.emailNotVerifiedHelp}</FrameText>
      <HairlineButton
        type="button"
        block
        onClick={() => hardNavigate(SUPPORT_ROUTE)}
      >
        {copy.contactSupport}
      </HairlineButton>
      <HairlineButton type="button" block onClick={() => void logoutUser()}>
        {copy.signInAsSomeoneElse}
      </HairlineButton>
    </>
  )
}

/** The invitation could not be read. Never shows its contents (S3). */
function ProblemCard({
  problem,
  onRetry,
}: {
  problem: InvitationProblem
  onRetry: () => void
}): React.JSX.Element {
  switch (problem) {
    case 'E17':
      return (
        <InvitationFrame>
          <FrameText tone="body">{copy.differentAddress}</FrameText>
          <HairlineButton type="button" block onClick={() => void logoutUser()}>
            {copy.signInAsSomeoneElse}
          </HairlineButton>
        </InvitationFrame>
      )
    case 'E18':
      return (
        <InvitationFrame>
          <EmailNotVerified />
        </InvitationFrame>
      )
    case 'E4':
      return (
        <InvitationFrame>
          <FrameText tone="body">{copy.expiredRoot}</FrameText>
        </InvitationFrame>
      )
    case 'E5':
      return (
        <InvitationFrame>
          <FrameText tone="body">{copy.revoked}</FrameText>
        </InvitationFrame>
      )
    case 'E6':
      return (
        <InvitationFrame>
          <FrameText tone="body">{copy.voidAdmin}</FrameText>
        </InvitationFrame>
      )
    case 'E7':
      return (
        <InvitationFrame>
          <FrameText tone="body">{copy.alreadyAccepted}</FrameText>
        </InvitationFrame>
      )
    case 'NOT_FOUND':
      return (
        <InvitationFrame>
          <FrameText tone="body">{copy.notFound}</FrameText>
        </InvitationFrame>
      )
    case 'signedOut':
      return (
        <InvitationFrame>
          <FrameText tone="body">{invitationCopy.errors.signedOut}</FrameText>
          <HairlineButton type="button" block onClick={() => void logoutUser()}>
            {copy.signIn}
          </HairlineButton>
        </InvitationFrame>
      )
    default:
      // E9, offline, or anything unexpected: the link is not spent.
      return (
        <InvitationFrame>
          <FrameText tone="body">{copy.notCompleted}</FrameText>
          <GradientButton type="button" block onClick={onRetry}>
            {copy.retry}
          </GradientButton>
        </InvitationFrame>
      )
  }
}

/**
 * SCR-INV-04 — Review invitation (FLOW-ONB-02 steps 5–7). Informed consent:
 * who invited them, to what, what it does and does not let them do, and
 * when it expires — before they accept or decline.
 */
export function ReviewInvitationView(): React.JSX.Element {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { status } = useSession()
  const token = useAppSelector((state) => state.auth.token)
  // P9: a Kind O or Kind A invitee confirms their identity before accepting.
  const needsIdentity = usePlatformAccount()?.isIdentityConfirmed === false
  const [screen, setScreen] = useState<Screen>({ kind: 'loading' })
  const [busy, setBusy] = useState<'ACCEPT' | 'DECLINE' | null>(null)
  const [actionProblem, setActionProblem] = useState<InvitationProblem | null>(
    null,
  )

  const load = useCallback(async (): Promise<void> => {
    setScreen({ kind: 'loading' })
    const result = await readMyInvitation(id)
    if (result.ok) {
      setScreen({
        kind: 'invitation',
        view: result.value,
        state: inviteeStateOf(result.value.status),
      })
      return
    }
    setScreen({
      kind: 'problem',
      problem: classifyInvitationFailure(result.failure),
    })
  }, [id])

  useEffect(() => {
    if (status === 'unauthenticated') {
      setScreen({ kind: 'signedOut' })
    } else if (status === 'authenticated' && token) {
      void load()
    }
  }, [status, token, load])

  const respond = async (decision: 'ACCEPT' | 'DECLINE'): Promise<void> => {
    if (screen.kind !== 'invitation') {
      return
    }
    setBusy(decision)
    setActionProblem(null)
    const result = await respondToInvitation(id, decision)
    if (result.ok && decision === 'ACCEPT') {
      // Stay busy until the next screen takes over, so a second press can't
      // answer an invitation that has already been accepted.
      router.push(
        `/organisation-invitations/${encodeURIComponent(id)}/accepted`,
      )
      return
    }
    setBusy(null)
    if (result.ok) {
      setScreen({ ...screen, state: 'declined' })
      return
    }
    const problem = classifyInvitationFailure(result.failure)
    // A lapse found at the step-8 re-check becomes the invitation's state.
    const asState: Partial<Record<InvitationProblem, InviteeState>> = {
      E4: 'expired',
      E5: 'revoked',
      E6: 'void',
      E7: 'accepted',
    }
    const state = asState[problem]
    if (state) {
      setScreen({ ...screen, state })
      return
    }
    setActionProblem(problem)
  }

  const here = `/organisation-invitations/${encodeURIComponent(id)}`

  if (screen.kind === 'loading') {
    return (
      <InvitationFrame>
        <div className="flex items-center gap-3">
          <Loader size={24} isExpand={false} />
          <FrameText>{copy.checking}</FrameText>
        </div>
      </InvitationFrame>
    )
  }

  if (screen.kind === 'signedOut') {
    // ONB-02/A1 — promise the return trip; leaving to sign up is where
    // invitees are lost. An address in the emailed link goes with them.
    const email = emailFromLink(new URLSearchParams(window.location.search))
    const back = `redirectTo=${encodeURIComponent(here)}`
    return (
      <InvitationFrame>
        <InfoNote>{copy.needAccount}</InfoNote>
        <GradientButton
          type="button"
          block
          onClick={() => router.push(withEmail(`/sign-up?${back}`, email))}
        >
          {copy.createAccount}
          <Icon name="arrowRight" size={15} />
        </GradientButton>
        <FrameText>
          {copy.haveAccount}{' '}
          <a
            href={withEmail(`/sign-in?${back}`, email)}
            className="ndi-plainlink text-bhutanndi-accent font-medium"
          >
            {copy.signIn}
          </a>
        </FrameText>
      </InvitationFrame>
    )
  }

  if (screen.kind === 'problem') {
    return <ProblemCard problem={screen.problem} onRetry={() => void load()} />
  }

  const { view, state } = screen
  const inviter = inviterName(view)
  const organisation = organisationName(view)
  const isAdmin = view.kind === 'PLATFORM_ADMIN'

  if (state !== 'open') {
    return (
      <InvitationFrame>
        <ClosedState view={view} state={state} id={id} />
      </InvitationFrame>
    )
  }

  const expires = formatDate(view.expiresAt)
  const days = daysLeft(view.expiresAt)

  return (
    <InvitationFrame>
      <FrameHeading>{copy.heading(inviter, organisation)}</FrameHeading>

      <ConsequenceBox
        doesHeading={copy.whatYouCanDo}
        does={
          isAdmin ? copy.youWillAdmin : copy.youWillOrganisation(organisation)
        }
        doesNotHeading={copy.whatItDoesNot}
        doesNot={
          isAdmin
            ? copy.notIncludedAdmin
            : copy.notIncludedOrganisation(organisation)
        }
        whyHeading={copy.purposeNote}
        why={view.purposeNote}
      />

      {expires ? (
        <FrameText>
          {copy.expiresLabel}
          {' · '}
          {days === null ? expires : copy.daysLeft(days)}
        </FrameText>
      ) : null}

      {actionProblem === 'E15' || needsIdentity ? (
        <IdentityRequired action="accept" />
      ) : null}
      {actionProblem === 'E18' ? <EmailNotVerified /> : null}
      {actionProblem && actionProblem !== 'E15' && actionProblem !== 'E18' ? (
        <FrameText tone="danger">
          {actionProblem === 'E17' ? copy.differentAddress : copy.notCompleted}
        </FrameText>
      ) : null}

      <div className="flex flex-col gap-3 min-[561px]:flex-row-reverse">
        <GradientButton
          type="button"
          block
          disabled={busy !== null || needsIdentity}
          onClick={() => void respond('ACCEPT')}
        >
          {busy === 'ACCEPT' ? copy.accepting : copy.accept}
        </GradientButton>
        <HairlineButton
          type="button"
          block
          disabled={busy !== null}
          onClick={() => void respond('DECLINE')}
        >
          {busy === 'DECLINE' ? copy.declining : copy.decline}
        </HairlineButton>
      </div>
    </InvitationFrame>
  )
}
