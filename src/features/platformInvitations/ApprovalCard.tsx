'use client'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
  revokeInvitation,
} from './invitationApi'
import {
  invitationCopy,
  kindLabel,
  purposeLabel,
  statusLabel,
} from '@/config/copy/invitations'

import { AuthAlert } from '@/components/bhutanndi/ui/AuthAlert'
import { DetailList } from '@/components/bhutanndi/ui/DetailList'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import { Icon } from '@/components/bhutanndi/ui/icons'
import { IdentityRequired } from './IdentityRequired'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import { StatusPill } from '@/components/bhutanndi/ui/StatusPill'
import { adminProblemMessage } from './invitationMessages'
import { approvalBlocked } from './approvalDesignation'
import { designationRows } from './approvalDesignationRows'

const copy = invitationCopy.approvals

type Step = 'approve' | 'refuse' | 'withdraw' | null
type Busy = 'approve' | 'refuse' | 'ask' | 'withdraw' | null

const formatDate = (iso: string): string => {
  const date = new Date(iso)
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
}

/** The confirmation each decision waits behind, as the prototype has it. */
function ConfirmDialog({
  open,
  title,
  children,
  onClose,
  footer,
}: {
  open: boolean
  title: string
  children: React.ReactNode
  onClose: () => void
  footer: React.ReactNode
}): React.JSX.Element {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          onClose()
        }
      }}
    >
      {/* The Studio header and sidebar sit above a dialog's default z-50. */}
      <DialogContent className="z-[70]" overlayClassName="z-[70]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription asChild>
            <div className="flex flex-col gap-3">{children}</div>
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">{footer}</DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** One proposed invitation waiting for a second administrator. */
export function ApprovalCard({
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
  const [step, setStep] = useState<Step>(null)
  const [asking, setAsking] = useState(false)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState<Busy>(null)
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
  const off = readOnly || answered || busy !== null
  const blocked = approvalBlocked(invitation, isMine)
  // E11 and a blocked approval: said in place of the controls, never after
  // pressing them.
  const guidance = blocked ?? (selfApproval ? copy.selfApproval : copy.hint)

  const fail = (
    failure: Parameters<typeof classifyInvitationFailure>[0],
  ): void => {
    setStep(null)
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
    setStep(null)
    setAnswered(true)
    onDone(
      result.value.delivered === false
        ? copy.approvedNotDelivered(invitation.email)
        : copy.approved,
    )
  }

  const withdraw = async (): Promise<void> => {
    setBusy('withdraw')
    setProblem(null)
    const result = await revokeInvitation(invitation.id)
    setBusy(null)
    if (!result.ok) {
      fail(result.failure)
      return
    }
    setStep(null)
    setAnswered(true)
    onDone(copy.withdrawn)
  }

  const refuse = async (): Promise<void> => {
    const reason = text.trim()
    if (!reason) {
      return
    }
    setBusy('refuse')
    setProblem(null)
    const result = await rejectInvitation(invitation.id, reason)
    setBusy(null)
    if (!result.ok) {
      fail(result.failure)
      return
    }
    setStep(null)
    setAnswered(true)
    onDone(copy.refused)
  }

  const ask = async (): Promise<void> => {
    const question = text.trim()
    if (!question) {
      return
    }
    setBusy('ask')
    setProblem(null)
    const result = await askAboutInvitation(invitation.id, question)
    setBusy(null)
    if (!result.ok) {
      fail(result.failure)
      return
    }
    // Asking leaves the invitation open: back to the choices.
    setText('')
    setAsking(false)
    onDone(copy.asked)
  }

  const details = [
    ...(invitation.registrationNumber
      ? [
          {
            label: copy.legalIdentity,
            value: invitation.registrationNumber,
          },
        ]
      : []),
    {
      label: copy.broughtOnFor,
      value: invitation.purpose
        ? purposeLabel[invitation.purpose]
        : kindLabel[invitation.kind],
    },
    ...(invitation.purposeNote
      ? [{ label: copy.willIssue, value: invitation.purposeNote }]
      : []),
    ...designationRows(invitation),
    { label: copy.invitationTo, value: invitation.email },
    {
      label: copy.proposedByLabel,
      value: [proposer, formatDate(invitation.createDateTime)]
        .filter(Boolean)
        .join(', '),
    },
  ]

  const message =
    problem && problem !== 'E15' ? adminProblemMessage(problem) : null
  const closeStep = (): void => {
    if (busy === null) {
      setStep(null)
    }
  }

  return (
    <Panel>
      <article className="relative z-[4] flex flex-col gap-4">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1.5">
            <span className={`${LABEL_CLASS} tracking-[0.2em]`}>
              {copy.kicker}
            </span>
            <h2 className="font-display text-bhutanndi-strong m-0 text-[18px] leading-[1.3] font-semibold">
              {subject}
            </h2>
            {days !== null ? (
              <p className="text-bhutanndi-faint m-0 text-[12.5px]">
                {copy.daysLeft(days)}
              </p>
            ) : null}
          </div>
          <StatusPill status={statusLabel[invitation.status]} />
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

        <div className="border-bhutanndi-subtle flex flex-col gap-3 border-t pt-4">
          <p className="text-bhutanndi-muted m-0 text-[13.5px] leading-[1.55]">
            {guidance}
          </p>

          {asking && !selfApproval ? (
            <label className={FIELD_BLOCK_CLASS}>
              <span className={LABEL_CLASS}>{copy.questionLabel}</span>
              <textarea
                rows={3}
                value={text}
                onChange={(e) => setText(e.target.value)}
                className={`${FIELD_CLASS} py-3`}
              />
              <span className="text-bhutanndi-faint text-[12px]">
                {copy.questionHelper}
              </span>
            </label>
          ) : null}

          <div className="flex flex-wrap gap-3">
            {selfApproval ? (
              <>
                <GradientButton type="button" disabled>
                  <Icon name="check" size={15} strokeWidth={2} />
                  {copy.approve}
                </GradientButton>
                {isMine ? (
                  <HairlineButton
                    type="button"
                    disabled={off}
                    onClick={() => setStep('withdraw')}
                  >
                    {copy.withdrawIt}
                  </HairlineButton>
                ) : null}
              </>
            ) : null}
            {!selfApproval && !asking ? (
              <>
                <GradientButton
                  type="button"
                  disabled={off || blocked !== null}
                  onClick={() => setStep('approve')}
                >
                  <Icon name="check" size={15} strokeWidth={2} />
                  {copy.approve}
                </GradientButton>
                <HairlineButton
                  type="button"
                  disabled={off}
                  onClick={() => {
                    setText('')
                    setStep('refuse')
                  }}
                >
                  {copy.refuse}
                </HairlineButton>
                <HairlineButton
                  type="button"
                  disabled={off}
                  onClick={() => {
                    setText('')
                    setAsking(true)
                  }}
                >
                  {invitation.infoRequest ? copy.askAgain : copy.ask}
                </HairlineButton>
              </>
            ) : null}
            {!selfApproval && asking ? (
              <>
                <GradientButton
                  type="button"
                  disabled={off || !text.trim()}
                  onClick={() => void ask()}
                >
                  {busy === 'ask' ? copy.asking : copy.send}
                </GradientButton>
                <HairlineButton type="button" onClick={() => setAsking(false)}>
                  {copy.cancel}
                </HairlineButton>
              </>
            ) : null}
          </div>
        </div>
      </article>

      <ConfirmDialog
        open={step === 'approve'}
        title={copy.approveTitle(subject)}
        onClose={closeStep}
        footer={
          <>
            <HairlineButton type="button" onClick={closeStep}>
              {copy.cancel}
            </HairlineButton>
            <GradientButton
              type="button"
              disabled={off}
              onClick={() => void approve()}
            >
              {busy === 'approve' ? copy.approving : copy.approveAndSend}
            </GradientButton>
          </>
        }
      >
        <p className="m-0">
          {isAdmin
            ? copy.confirmAdmin(invitation.email)
            : copy.confirmOrganisation}
        </p>
        <span className={LABEL_CLASS}>{copy.approveStopsHeading}</span>
        <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5">
          <li>{copy.approveSends(invitation.email)}</li>
          <li>{copy.approveRecorded}</li>
          {invitation.purpose === 'FOUNDATIONAL_ISSUER' ? (
            <li>{copy.approveNoIssue}</li>
          ) : null}
        </ul>
      </ConfirmDialog>

      <ConfirmDialog
        open={step === 'refuse'}
        title={copy.refuseTitle(subject)}
        onClose={closeStep}
        footer={
          <>
            <HairlineButton type="button" onClick={closeStep}>
              {copy.cancel}
            </HairlineButton>
            {/* E16: refusing needs a reason, so the button waits for one. */}
            <GradientButton
              type="button"
              disabled={off || !text.trim()}
              onClick={() => void refuse()}
            >
              {busy === 'refuse' ? copy.refusing : copy.refuse}
            </GradientButton>
          </>
        }
      >
        <p className="m-0">{copy.refuseBody}</p>
        <label className={FIELD_BLOCK_CLASS}>
          <span className={LABEL_CLASS}>{copy.refuseReasonLabel}</span>
          <textarea
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className={`${FIELD_CLASS} py-3`}
          />
          <span className="text-bhutanndi-faint text-[12px]">
            {copy.refuseReasonHelper}
          </span>
        </label>
      </ConfirmDialog>

      <ConfirmDialog
        open={step === 'withdraw'}
        title={copy.withdrawTitle(subject)}
        onClose={closeStep}
        footer={
          <>
            <HairlineButton type="button" onClick={closeStep}>
              {copy.cancel}
            </HairlineButton>
            <GradientButton
              type="button"
              disabled={off}
              onClick={() => void withdraw()}
            >
              {busy === 'withdraw' ? copy.withdrawing : copy.withdrawIt}
            </GradientButton>
          </>
        }
      >
        <p className="m-0">{copy.withdrawBody}</p>
      </ConfirmDialog>
    </Panel>
  )
}
