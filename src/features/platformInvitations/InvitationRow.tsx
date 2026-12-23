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
  invitationCopy,
  purposeLabel,
  statusLabel,
} from '@/config/copy/invitations'
import {
  replyAboutInvitation,
  resendInvitation,
  revokeInvitation,
} from './invitationApi'

import { type ApiResult } from '@/features/signup/signupApi'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import { StatusPill } from '@/components/bhutanndi/ui/StatusPill'

const copy = invitationCopy.pending

export interface Notice {
  tone: 'success' | 'danger'
  text: string
}

const formatDate = (iso: string | null): string => {
  if (!iso) {
    return '—'
  }
  const date = new Date(iso)
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
}

const textAction =
  'text-bhutanndi-muted hover:text-bhutanndi-strong cursor-pointer border-0 bg-transparent p-0 text-[13px] font-medium disabled:cursor-default disabled:opacity-50'

/** One invitation in the Open or Settled table. */
export function InvitationRow({
  invitation,
  isMine,
  actionsOff,
  onDone,
  onNotice,
  onFailed,
  onCorrect,
}: {
  invitation: OrganisationInvitation
  isMine: boolean
  actionsOff: boolean
  onDone: (text: string) => void
  onNotice: (notice: Notice) => void
  onFailed: (problem: InvitationProblem) => void
  onCorrect: () => void
}): React.JSX.Element {
  const [confirming, setConfirming] = useState(false)
  const [replying, setReplying] = useState(false)
  const [reply, setReply] = useState('')
  const [busy, setBusy] = useState(false)

  const live =
    invitation.status === 'PENDING' || invitation.status === 'PENDING_APPROVAL'
  const approver = invitation.infoRequestedByName || invitationCopy.anotherAdmin
  const awaitingReply = Boolean(
    invitation.infoRequest && !invitation.infoResponse,
  )
  // PR #159: before approval only the inviter may withdraw an invitation; once
  // it is sent any platform administrator may cancel it. Only the inviter
  // resends. The platform enforces this (E1); the screen just doesn't offer
  // what would be refused.
  const awaitingApproval = invitation.status === 'PENDING_APPROVAL'
  // Nothing expires until it is sent: while it waits for a second
  // administrator the row shows "—", as the prototype does. The approvers'
  // deadline is on the approval card instead.
  const days = awaitingApproval ? null : daysLeft(invitation.expiresAt)
  const canCancel = awaitingApproval ? isMine : true
  const canResend = isMine && invitation.status === 'PENDING'
  const showActions = live && !actionsOff && !confirming && !replying
  const cancelLabel = awaitingApproval ? copy.withdraw : copy.revoke

  async function run<T>(
    action: () => Promise<ApiResult<T>>,
    successText: string,
    /** E8: a text when the call worked but the email did not go. */
    problemWith?: (value: T) => string | null,
  ): Promise<void> {
    setBusy(true)
    const result = await action()
    setBusy(false)
    if (result.ok) {
      setConfirming(false)
      setReplying(false)
      const problem = problemWith ? problemWith(result.value) : null
      if (problem) {
        onNotice({ tone: 'danger', text: problem })
      } else {
        onDone(successText)
      }
    } else {
      onFailed(classifyInvitationFailure(result.failure))
    }
  }

  const inviter = invitation.issuedByRoot
    ? invitationCopy.rootInviterName
    : invitation.createdByName
  let expires = formatDate(invitation.expiresAt)
  if (live && days !== null) {
    expires = copy.daysLeft(days)
  } else if (awaitingApproval) {
    expires = '—'
  }
  let organisationNote: string | null = null
  if (invitation.purposeNote) {
    organisationNote = invitation.purposeNote
  } else if (invitation.purpose) {
    organisationNote = purposeLabel[invitation.purpose]
  }

  return (
    <tr>
      <td>
        <div className="flex flex-col gap-1">
          <span className="text-bhutanndi-strong break-all">
            {invitation.email}
          </span>
          {inviter ? (
            <span className="text-bhutanndi-faint text-[12.5px]">
              {copy.invitedBy(inviter)}
            </span>
          ) : null}
          {invitation.status === 'REJECTED' && invitation.rejectReason ? (
            <span className="flex flex-col gap-0.5 text-[12.5px]">
              <span style={{ color: 'var(--bhutanndi-text-danger)' }}>
                {copy.refusedHeading}
              </span>
              <span className="text-bhutanndi-body">
                <span className="text-bhutanndi-faint">
                  {copy.refusedReasonLabel}
                </span>{' '}
                {invitation.rejectReason}
              </span>
            </span>
          ) : null}
          {invitation.infoRequest ? (
            <span className="text-bhutanndi-body text-[12.5px]">
              {copy.question(approver, invitation.infoRequest)}
            </span>
          ) : null}

          {replying ? (
            <div className="mt-2 flex flex-col gap-2">
              <p className="text-bhutanndi-muted m-0 text-[12.5px]">
                {copy.replyGuidance(approver)}
              </p>
              <label className={FIELD_BLOCK_CLASS}>
                <span className={LABEL_CLASS}>{copy.replyLabel}</span>
                <textarea
                  rows={2}
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  className={`${FIELD_CLASS} py-2`}
                />
              </label>
              <div className="flex gap-2">
                <GradientButton
                  type="button"
                  disabled={busy || !reply.trim()}
                  onClick={() =>
                    void run(
                      () => replyAboutInvitation(invitation.id, reply.trim()),
                      copy.replySent,
                    )
                  }
                >
                  {copy.sendReply}
                </GradientButton>
                <HairlineButton
                  type="button"
                  onClick={() => setReplying(false)}
                >
                  {invitationCopy.invite.cancel}
                </HairlineButton>
              </div>
            </div>
          ) : null}

          {confirming ? (
            <div className="mt-2 flex flex-col gap-2">
              <p className="text-bhutanndi-body m-0 text-[12.5px]">
                {copy.revokeConfirm}
              </p>
              <div className="flex gap-2">
                <GradientButton
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void run(
                      () => revokeInvitation(invitation.id),
                      copy.revoked,
                    )
                  }
                >
                  {cancelLabel}
                </GradientButton>
                <HairlineButton
                  type="button"
                  onClick={() => setConfirming(false)}
                >
                  {invitationCopy.invite.cancel}
                </HairlineButton>
              </div>
            </div>
          ) : null}
        </div>
      </td>
      <td>
        <div className="flex flex-col gap-1">
          <span className="text-bhutanndi-strong">
            {invitation.orgName ?? copy.adminOrganisation}
          </span>
          {organisationNote ? (
            <span className="text-bhutanndi-muted max-w-[28ch] text-[12.5px] leading-[1.45]">
              {organisationNote}
            </span>
          ) : null}
        </div>
      </td>
      <td className="whitespace-nowrap">
        {awaitingApproval
          ? copy.notSent
          : formatDate(invitation.lastSentAt ?? invitation.sentAt)}
      </td>
      <td className="whitespace-nowrap">{expires}</td>
      <td>
        <StatusPill status={statusLabel[invitation.status]} />
      </td>
      <td>
        {showActions ? (
          <div className="flex flex-wrap justify-end gap-x-3.5 gap-y-1">
            {isMine && awaitingReply ? (
              <button
                type="button"
                disabled={busy}
                className={textAction}
                onClick={() => setReplying(true)}
              >
                {copy.replyLabel}
              </button>
            ) : null}
            {canResend ? (
              <button
                type="button"
                disabled={busy}
                className={textAction}
                onClick={() =>
                  void run(
                    () => resendInvitation(invitation.id),
                    copy.resent,
                    (sent) => {
                      if (sent?.delivered === false) {
                        return copy.notDelivered(invitation.email)
                      }
                      return null
                    },
                  )
                }
              >
                {copy.resend}
              </button>
            ) : null}
            {canCancel ? (
              <>
                <button
                  type="button"
                  disabled={busy}
                  className={textAction}
                  onClick={onCorrect}
                >
                  {copy.correctAddress}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  className={textAction}
                  onClick={() => setConfirming(true)}
                >
                  {cancelLabel}
                </button>
              </>
            ) : null}
          </div>
        ) : null}
      </td>
    </tr>
  )
}
