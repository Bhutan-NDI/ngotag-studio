'use client'

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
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
  kindLabel,
  purposeLabel,
  statusLabel,
} from '@/config/copy/invitations'
import {
  replyAboutInvitation,
  resendInvitation,
  revokeInvitation,
} from './invitationApi'

import { type ApiResult } from '@/features/signup/signupApi'
import { AuthAlert } from '@/components/bhutanndi/ui/AuthAlert'
import { DataTable } from '@/components/bhutanndi/ui/DataTable'
import { EmptyState } from '@/components/bhutanndi/ui/EmptyState'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import { Icon } from '@/components/bhutanndi/ui/icons'
import Loader from '@/components/Loader'
import { MoreHorizontal } from 'lucide-react'
import { PageHeader } from '@/components/bhutanndi/ui/PageHeader'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import { StatusPill } from '@/components/bhutanndi/ui/StatusPill'
import { adminProblemMessage } from './invitationMessages'
import { useInvitationList } from './useInvitationList'
import { usePlatformAccount } from './usePlatformAccount'
import { useRouter } from 'next/navigation'

export const INVITE_ROUTE = '/platform/invitations/new'

const copy = invitationCopy.pending

interface Notice {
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

/**
 * The form fields a corrected invitation keeps; the address is re-entered.
 * `replaces` names the invitation to withdraw once the new one exists, so
 * abandoning the form leaves the original in place.
 */
const correctionQuery = (invitation: OrganisationInvitation): string => {
  const params = new URLSearchParams({
    kind: invitation.kind,
    replaces: invitation.id,
  })
  if (invitation.orgName) {
    params.set('orgName', invitation.orgName)
  }
  if (invitation.registrationNumber) {
    params.set('registrationNumber', invitation.registrationNumber)
  }
  if (invitation.purpose) {
    params.set('purpose', invitation.purpose)
  }
  if (invitation.purposeNote) {
    params.set('purposeNote', invitation.purposeNote)
  }
  return params.toString()
}

function InvitationRow({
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
  const [confirming, setConfirming] = useState<'revoke' | null>(null)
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
  // What is running down: the invitation's expiry once sent, the approvers'
  // deadline while it waits for approval.
  const days = daysLeft(
    awaitingApproval ? invitation.approvalDeadline : invitation.expiresAt,
  )
  const canCancel = awaitingApproval ? isMine : true
  const canResend = isMine && invitation.status === 'PENDING'

  async function run<T>(
    action: () => Promise<ApiResult<T>>,
    successText: string,
    after?: () => void,
    /** E8: a text when the call worked but the email did not go. */
    problemWith?: (value: T) => string | null,
  ): Promise<void> {
    setBusy(true)
    const result = await action()
    setBusy(false)
    if (result.ok) {
      setConfirming(null)
      setReplying(false)
      const problem = problemWith ? problemWith(result.value) : null
      if (problem) {
        onNotice({ tone: 'danger', text: problem })
      } else if (after) {
        after()
      } else {
        onDone(successText)
      }
    } else {
      onFailed(classifyInvitationFailure(result.failure))
    }
  }

  return (
    <tr>
      <td>
        <div className="flex flex-col gap-1">
          <span className="text-bhutanndi-strong break-all">
            {invitation.email}
          </span>
          {invitation.orgName ? (
            <span className="text-bhutanndi-muted text-[12.5px]">
              {invitation.orgName}
            </span>
          ) : null}
          {invitation.status === 'PENDING_APPROVAL' ? (
            <span className="text-bhutanndi-faint text-[12.5px]">
              {copy.awaitingApproval}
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
                  {copy.revoke}
                </GradientButton>
                <HairlineButton
                  type="button"
                  onClick={() => setConfirming(null)}
                >
                  {invitationCopy.invite.cancel}
                </HairlineButton>
              </div>
            </div>
          ) : null}
        </div>
      </td>
      <td>
        {invitation.purpose
          ? purposeLabel[invitation.purpose]
          : kindLabel[invitation.kind]}
      </td>
      <td>
        <StatusPill status={statusLabel[invitation.status]} />
      </td>
      <td>{formatDate(invitation.lastSentAt ?? invitation.sentAt)}</td>
      <td>
        {(invitation.status === 'PENDING' || awaitingApproval) && days !== null
          ? copy.daysUnit(days)
          : formatDate(invitation.expiresAt)}
      </td>
      <td>
        {live &&
        !actionsOff &&
        !confirming &&
        !replying &&
        (canResend || canCancel || (isMine && awaitingReply)) ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                disabled={busy}
                aria-label={copy.actionsFor(invitation.email)}
                className="ndi-hairline-btn text-bhutanndi-body inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-transparent bg-transparent"
              >
                <MoreHorizontal className="size-4" aria-hidden="true" />
              </button>
            </DropdownMenuTrigger>
            {/* Above the fixed top bar (z-60), so a row near the top of the
                list doesn't open its menu behind it. */}
            <DropdownMenuContent align="end" className="z-[70]">
              {isMine && awaitingReply ? (
                <DropdownMenuItem
                  className="cursor-pointer"
                  onSelect={() => setReplying(true)}
                >
                  {copy.replyLabel}
                </DropdownMenuItem>
              ) : null}
              {canResend ? (
                <DropdownMenuItem
                  className="cursor-pointer"
                  onSelect={() =>
                    void run(
                      () => resendInvitation(invitation.id),
                      copy.resent,
                      undefined,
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
                </DropdownMenuItem>
              ) : null}
              {canCancel ? (
                <>
                  <DropdownMenuItem
                    className="cursor-pointer"
                    onSelect={onCorrect}
                  >
                    {copy.correctAddress}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="cursor-pointer"
                    variant="destructive"
                    onSelect={() => setConfirming('revoke')}
                  >
                    {copy.revoke}
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </td>
    </tr>
  )
}

/**
 * SCR-INV-03 — Pending invitations (FLOW-ONB-02 step 4): what is outstanding,
 * and where each stands. The admin list, resend and revoke routes this uses
 * are proposed and not yet in §7.2; until they exist the page says so.
 */
export function PendingInvitationsView(): React.JSX.Element {
  const router = useRouter()
  const { state, reload } = useInvitationList({})
  const myId = usePlatformAccount()?.id ?? null
  const [notice, setNotice] = useState<Notice | null>(null)

  const items =
    state.kind === 'ready' || state.kind === 'error' ? state.items : []
  const stale = state.kind === 'error'

  const done = (text: string): void => {
    setNotice({ tone: 'success', text })
    reload()
  }
  const failed = (problem: InvitationProblem): void =>
    setNotice({ tone: 'danger', text: adminProblemMessage(problem) })

  return (
    <div className="flex flex-col gap-6 p-6">
      <PageHeader
        crumbs={[{ label: copy.title }]}
        title={copy.title}
        actions={
          <GradientButton
            type="button"
            onClick={() => router.push(INVITE_ROUTE)}
          >
            <Icon name="plus" size={16} strokeWidth={2} />
            {copy.invite}
          </GradientButton>
        }
      />
      <p className="text-bhutanndi-muted m-0 max-w-[70ch] text-[14px] leading-[1.6]">
        {copy.lead}
      </p>

      {notice ? (
        <AuthAlert
          variant={notice.tone}
          message={notice.text}
          onDismiss={() => setNotice(null)}
        />
      ) : null}
      {stale ? (
        <AuthAlert variant="danger" message={copy.stale} onDismiss={reload} />
      ) : null}

      {state.kind === 'loading' ? (
        <div className="flex justify-center p-10">
          <Loader />
        </div>
      ) : null}

      {state.kind === 'unavailable' ? (
        <Panel>
          <EmptyState
            icon="info"
            title={copy.listUnavailableTitle}
            message={copy.listUnavailableMessage}
          />
        </Panel>
      ) : null}

      {state.kind === 'ready' || state.kind === 'error' ? (
        <Panel padded={false}>
          <DataTable
            columns={[...copy.columns]}
            empty={{
              icon: 'mail',
              title: copy.emptyTitle,
              message: copy.emptyMessage,
            }}
          >
            {items.length > 0
              ? items.map((invitation) => (
                  <InvitationRow
                    key={invitation.id}
                    invitation={invitation}
                    isMine={myId !== null && invitation.createdBy === myId}
                    actionsOff={stale}
                    onDone={done}
                    onNotice={setNotice}
                    onFailed={failed}
                    onCorrect={() =>
                      router.push(
                        `${INVITE_ROUTE}?${correctionQuery(invitation)}`,
                      )
                    }
                  />
                ))
              : null}
          </DataTable>
        </Panel>
      ) : null}
    </div>
  )
}
