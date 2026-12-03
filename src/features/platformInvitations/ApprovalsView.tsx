'use client'

import {
  FIELD_BLOCK_CLASS,
  FIELD_CLASS,
  LABEL_CLASS,
} from '@/components/bhutanndi/ui/formStyles'
import {
  type InvitationProblem,
  type OrganisationInvitation,
  classifyInvitationFailure,
  daysLeft,
} from './invitationContract'
import React, { useState } from 'react'
import {
  approveInvitation,
  askAboutInvitation,
  rejectInvitation,
} from './invitationApi'
import {
  invitationCopy,
  kindLabel,
  purposeLabel,
} from '@/config/copy/invitations'

import { AuthAlert } from '@/components/bhutanndi/ui/AuthAlert'
import { DetailList } from '@/components/bhutanndi/ui/DetailList'
import { EmptyState } from '@/components/bhutanndi/ui/EmptyState'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import { IdentityRequired } from './IdentityRequired'
import Loader from '@/components/Loader'
import { PageHeader } from '@/components/bhutanndi/ui/PageHeader'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import { adminProblemMessage } from './invitationMessages'
import { useInvitationList } from './useInvitationList'
import { usePlatformAccount } from './usePlatformAccount'

const copy = invitationCopy.approvals

type Mode = 'idle' | 'refusing' | 'asking'

function ApprovalCard({
  invitation,
  isMine,
  readOnly,
  onDone,
  onStale,
}: {
  invitation: OrganisationInvitation
  isMine: boolean
  readOnly: boolean
  onDone: (message: string) => void
  /** The invitation has moved on since the list was read: read it again. */
  onStale: () => void
}): React.JSX.Element {
  const [mode, setMode] = useState<Mode>('idle')
  const [text, setText] = useState('')
  const [busy, setBusy] = useState<'approve' | 'refuse' | 'ask' | null>(null)
  // Answered: the controls stay off until the list is read again and the
  // card goes (or is redrawn), so a second press can't repeat it.
  const [answered, setAnswered] = useState(false)
  const [problem, setProblem] = useState<InvitationProblem | null>(null)
  // The platform may also refuse with E11 (e.g. the profile hadn't loaded).
  const [refusedAsSelf, setRefusedAsSelf] = useState(false)
  const selfApproval = isMine || refusedAsSelf

  const isAdmin = invitation.kind === 'PLATFORM_ADMIN'
  const proposer = invitation.createdByName || invitationCopy.anotherAdmin
  const days = daysLeft(invitation.approvalDeadline)
  const subject = isAdmin
    ? invitation.email
    : (invitation.orgName ?? invitation.email)

  const fail = (
    failure: Parameters<typeof classifyInvitationFailure>[0],
  ): void => {
    const found = classifyInvitationFailure(failure)
    if (found === 'E11') {
      setRefusedAsSelf(true)
      return
    }
    setProblem(found)
    // Expired, revoked, already decided: what is on screen is out of date.
    if (found === 'E4' || found === 'E5' || found === 'WRONG_STATE') {
      onStale()
    }
  }

  const approve = async (): Promise<void> => {
    setBusy('approve')
    setProblem(null)
    const result = await approveInvitation(invitation.id)
    setBusy(null)
    if (!result.ok) {
      fail(result.failure)
      return
    }
    setAnswered(true)
    onDone(
      result.value.delivered === false
        ? copy.approvedNotDelivered(invitation.email)
        : copy.approved,
    )
  }

  const submitText = async (): Promise<void> => {
    const value = text.trim()
    if (!value) {
      return
    }
    setProblem(null)
    if (mode === 'refusing') {
      setBusy('refuse')
      const result = await rejectInvitation(invitation.id, value)
      setBusy(null)
      if (!result.ok) {
        fail(result.failure)
        return
      }
      setAnswered(true)
      onDone(copy.refused)
    } else {
      setBusy('ask')
      const result = await askAboutInvitation(invitation.id, value)
      setBusy(null)
      if (!result.ok) {
        fail(result.failure)
        return
      }
      // Asking leaves the invitation open: back to the three choices.
      setText('')
      setMode('idle')
      onDone(copy.asked)
    }
  }

  const details = [
    { label: invitationCopy.invite.emailLabel, value: invitation.email },
    {
      label: invitationCopy.invite.kindLabel,
      value: kindLabel[invitation.kind],
    },
    ...(invitation.purpose
      ? [
          {
            label: invitationCopy.invite.purposeLabel,
            value: purposeLabel[invitation.purpose],
          },
        ]
      : []),
    ...(invitation.registrationNumber
      ? [
          {
            label: invitationCopy.invite.registrationNumberLabel,
            value: invitation.registrationNumber,
            mono: true,
          },
        ]
      : []),
    ...(invitation.purposeNote
      ? [
          {
            label: invitationCopy.invite.purposeNoteLabel,
            value: invitation.purposeNote,
          },
        ]
      : []),
  ]

  const message =
    problem && problem !== 'E15' ? adminProblemMessage(problem) : null

  return (
    <Panel>
      <article className="relative z-[4] flex flex-col gap-4">
        <header className="flex flex-col gap-1">
          <h2 className="font-display text-bhutanndi-strong m-0 text-[18px] leading-[1.3] font-semibold">
            {subject}
          </h2>
          <p className="text-bhutanndi-muted m-0 text-[13px]">
            {copy.proposedBy(proposer)}
            {days !== null ? ` · ${copy.daysLeft(days)}` : ''}
          </p>
        </header>

        <DetailList items={details} />

        {invitation.infoRequest ? (
          <div className="border-bhutanndi-grid flex flex-col gap-1.5 rounded-xl border bg-[var(--bhutanndi-fill-sunk)] px-4 py-3 text-[13.5px] leading-[1.55]">
            <p className="text-bhutanndi-body m-0">
              {copy.questionAsked(
                invitation.infoRequestedByName || invitationCopy.anotherAdmin,
                invitation.infoRequest,
              )}
            </p>
            <p className="text-bhutanndi-muted m-0">
              {invitation.infoResponse
                ? copy.reply(invitation.infoResponse)
                : copy.waitingForReply(proposer)}
            </p>
            {days !== null ? (
              <p className="text-bhutanndi-faint m-0 text-[12.5px]">
                {copy.deadlineRunning(days)}
              </p>
            ) : null}
          </div>
        ) : null}

        {problem === 'E15' ? <IdentityRequired action="approve" /> : null}
        {message ? (
          <AuthAlert
            variant="danger"
            message={message}
            onDismiss={() => setProblem(null)}
          />
        ) : null}

        {selfApproval ? (
          // E11: in place of the controls, never after pressing them.
          <p className="border-bhutanndi-grid text-bhutanndi-body m-0 rounded-xl border px-4 py-3 text-[13.5px] leading-[1.55]">
            {copy.selfApproval}
          </p>
        ) : (
          <>
            <p className="text-bhutanndi-body m-0 text-[14px] leading-[1.6]">
              {isAdmin
                ? copy.confirmAdmin(invitation.email)
                : copy.confirmOrganisation}
            </p>

            {mode !== 'idle' ? (
              <label className={FIELD_BLOCK_CLASS}>
                <span className={LABEL_CLASS}>
                  {mode === 'refusing'
                    ? copy.refuseReasonLabel
                    : copy.questionLabel}
                </span>
                <textarea
                  rows={3}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className={`${FIELD_CLASS} py-3`}
                />
                <span className="text-bhutanndi-faint text-[12px]">
                  {mode === 'refusing'
                    ? copy.refuseReasonHelper
                    : copy.questionHelper}
                </span>
              </label>
            ) : null}

            <div className="flex flex-wrap gap-3">
              {mode === 'idle' ? (
                <>
                  <GradientButton
                    type="button"
                    disabled={readOnly || answered || busy !== null}
                    onClick={() => void approve()}
                  >
                    {busy === 'approve' ? copy.approving : copy.approve}
                  </GradientButton>
                  <HairlineButton
                    type="button"
                    disabled={readOnly || answered || busy !== null}
                    onClick={() => {
                      setText('')
                      setMode('refusing')
                    }}
                  >
                    {copy.refuse}
                  </HairlineButton>
                  <HairlineButton
                    type="button"
                    disabled={readOnly || answered || busy !== null}
                    onClick={() => {
                      setText('')
                      setMode('asking')
                    }}
                  >
                    {invitation.infoRequest ? copy.askAgain : copy.ask}
                  </HairlineButton>
                </>
              ) : (
                <>
                  {/* E16: refusing needs a reason, so the button waits for one. */}
                  <GradientButton
                    type="button"
                    disabled={
                      readOnly || answered || busy !== null || !text.trim()
                    }
                    onClick={() => void submitText()}
                  >
                    {mode === 'refusing'
                      ? busy === 'refuse'
                        ? copy.refusing
                        : copy.refuse
                      : busy === 'ask'
                        ? copy.asking
                        : copy.send}
                  </GradientButton>
                  <HairlineButton type="button" onClick={() => setMode('idle')}>
                    {copy.cancel}
                  </HairlineButton>
                </>
              )}
            </div>
          </>
        )}
      </article>
    </Panel>
  )
}

function ApprovalsQueue({
  myId,
  accountUnknown,
  needsIdentity,
}: {
  myId: string | null
  accountUnknown: boolean
  needsIdentity: boolean
}): React.JSX.Element {
  const { state, reload } = useInvitationList({ status: 'PENDING_APPROVAL' })
  const [notice, setNotice] = useState<string | null>(null)

  const items =
    state.kind === 'ready' || state.kind === 'error' ? state.items : []
  // Offline, P9 not met yet, or who is signed in unknown: show everything,
  // decide nothing.
  const readOnly = state.kind === 'error' || needsIdentity || accountUnknown

  return (
    <div className="flex flex-col gap-6 p-6">
      <PageHeader crumbs={[{ label: copy.crumb }]} title={copy.title} />
      <p className="text-bhutanndi-muted m-0 max-w-[70ch] text-[14px] leading-[1.6]">
        {copy.lead}
      </p>

      {notice ? (
        <AuthAlert
          variant="success"
          message={notice}
          onDismiss={() => setNotice(null)}
        />
      ) : null}
      {state.kind === 'error' ? (
        <AuthAlert
          variant="danger"
          message={copy.readOnly}
          onDismiss={reload}
        />
      ) : null}
      {needsIdentity ? <IdentityRequired action="approve" /> : null}

      {state.kind === 'loading' ? (
        <div className="flex justify-center p-10">
          <Loader />
        </div>
      ) : null}

      {state.kind === 'unavailable' ? (
        <Panel>
          <EmptyState
            icon="info"
            title={invitationCopy.pending.listUnavailableTitle}
            message={invitationCopy.pending.listUnavailableMessage}
          />
        </Panel>
      ) : null}

      {state.kind === 'ready' && items.length === 0 ? (
        <Panel>
          <EmptyState
            icon="check"
            title={copy.emptyTitle}
            message={copy.emptyMessage}
          />
        </Panel>
      ) : null}

      {items.map((invitation) => (
        <ApprovalCard
          key={invitation.id}
          invitation={invitation}
          isMine={myId !== null && invitation.createdBy === myId}
          readOnly={readOnly}
          onStale={reload}
          onDone={(message) => {
            setNotice(message)
            reload()
          }}
        />
      ))}
    </div>
  )
}

/**
 * SCR-INV-02 — Approvals: dual control for agency and administrator
 * invitations (FLOW-ONB-02 step 2, S2). Each pending item shows what is
 * being granted and who proposed it; the proposer sees the item with the
 * controls replaced by the reason they can't approve it (E11). The platform
 * enforces all of this — the screen only reflects it.
 *
 * Never shown to the root account (E13); the list route this reads is
 * proposed and not yet in §7.2.
 */
export function ApprovalsView(): React.JSX.Element {
  const account = usePlatformAccount()
  const isRoot = account?.isRootAccount === true

  // Who is signed in decides what each card offers (E11) and whether root
  // sees the queue at all (E13), so nothing is drawn before it is known.
  if (account === undefined) {
    return (
      <div className="flex justify-center p-10">
        <Loader />
      </div>
    )
  }

  // E13: never offered to the root account; this covers a direct visit.
  if (isRoot) {
    return (
      <div className="flex flex-col gap-6 p-6">
        <PageHeader crumbs={[{ label: copy.crumb }]} title={copy.title} />
        <Panel>
          <EmptyState
            icon="lock"
            title={copy.title}
            message={copy.notForRoot}
          />
        </Panel>
      </div>
    )
  }
  return (
    <ApprovalsQueue
      myId={account?.id ?? null}
      // The profile couldn't be read: show the queue, decide nothing.
      accountUnknown={account === null}
      needsIdentity={account?.isIdentityConfirmed === false}
    />
  )
}
