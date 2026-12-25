'use client'

import { ApproveDialog, StageNotes } from './DesignationReviewParts'
import {
  type Designation,
  type DesignationResult,
  entityTypesText,
  isProposer,
  scopeText,
  stageOf,
} from './designationContract'
import {
  DesignationGate,
  ReasonPanel,
  StageBadge,
  messageFor,
  provenanceItems,
} from './DesignationParts'
import React, { useState } from 'react'
import { useAdminDecisions, useDesignation } from './useDesignations'

import { AuthAlert } from '@/components/bhutanndi/ui/AuthAlert'
import { DESIGNATIONS_ROUTE } from './DesignationsListView'
import { DetailList } from '@/components/bhutanndi/ui/DetailList'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import { IdentityRequired } from '@/features/platformInvitations/IdentityRequired'
import { MockPreview } from './MockPreview'
import { PageHeader } from '@/components/bhutanndi/ui/PageHeader'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import { designationCopy } from '@/config/copy/designations'
import { isSampleId } from './platformDesignation'
import { resendHandoverEmail } from './platformDesignationApi'
import { usePlatformAccount } from '@/features/platformInvitations/usePlatformAccount'

const copy = designationCopy.review
const { common } = designationCopy

type Mode = 'idle' | 'refusing' | 'asking' | 'replying' | 'withdrawing'
type Busy =
  | 'approve'
  | 'refuse'
  | 'ask'
  | 'reply'
  | 'withdraw'
  | 'resend'
  | null

interface Notice {
  tone: 'success' | 'danger'
  text: string
}

const done = (text: string): Notice => ({ tone: 'success', text })

/**
 * SCR-DSG-02 — Approve a designation. Dual control: a rare, high-consequence
 * decision by someone with no practised routine. The consequence is stated at
 * the moment of decision, and the proposer's own approval is shown disabled
 * with the reason and who can, never refused after pressing.
 */
function ReviewBody({
  designation,
  onChange,
}: {
  designation: Designation
  onChange: (next: Designation) => void
}): React.JSX.Element {
  const account = usePlatformAccount()
  const decisions = useAdminDecisions(designation.id)
  const [mode, setMode] = useState<Mode>('idle')
  const [busy, setBusy] = useState<Busy>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [confirming, setConfirming] = useState(false)

  const stage = stageOf(designation)
  const mine = isProposer(designation, account?.id)
  // The NDI root account never decides on a proposal (FLOW-ONB-02 S2).
  // Until the account is known, nothing is offered: the proposer or the root
  // account must not see Approve and Refuse while the profile loads.
  const loadingAccount = account === undefined
  const isRoot = account?.isRootAccount === true
  const mayDecide = !loadingAccount && !mine && !isRoot
  const organisation = designation.organisation.name
  const sample = isSampleId(designation.id)
  // The platform takes no decision on these here, only on the invitation.
  const onInvitation = !sample && designation.kind === 'N'
  const needsIdentity =
    !sample && !isRoot && account?.isIdentityConfirmed === false
  const official = designation.official?.name ?? designation.ownerName
  const reader = loadingAccount
    ? 'unknown'
    : mine
      ? 'proposer'
      : mayDecide
        ? 'approver'
        : 'other'
  const canReply =
    mine &&
    !onInvitation &&
    stage === 'AWAITING_APPROVAL' &&
    designation.infoRequest?.answer === null

  const run = async (
    kind: Exclude<Busy, null>,
    call: () => Promise<DesignationResult<Designation>>,
    success: (next: Designation) => Notice,
  ): Promise<void> => {
    setBusy(kind)
    setNotice(null)
    const result = await call()
    setBusy(null)
    setConfirming(false)
    if (!result.ok) {
      setNotice({ tone: 'danger', text: messageFor(result.problem, 'admin') })
      return
    }
    setMode('idle')
    setNotice(success(result.value))
    onChange(result.value)
  }

  const approved = (next: Designation): Notice => {
    if (next.kind !== 'E' || !next.official) {
      return done(copy.approved(organisation))
    }
    return next.handoverEmailSent === false
      ? { tone: 'danger', text: copy.approvedNoEmail(next.official.name) }
      : done(copy.approvedOwnership(next.official.name, organisation))
  }

  const resend = async (): Promise<void> => {
    setBusy('resend')
    setNotice(null)
    const result = await resendHandoverEmail(designation.id)
    setBusy(null)
    if (!result.ok) {
      setNotice({ tone: 'danger', text: messageFor(result.problem, 'admin') })
    } else if (result.value.emailSent) {
      setNotice(done(copy.resent(official)))
    } else {
      setNotice({ tone: 'danger', text: copy.notResent })
    }
  }

  const details = [
    { label: common.legalIdentity, value: organisation },
    ...(designation.official
      ? [
          {
            label: common.official,
            value: `${designation.official.name}, ${designation.official.email}`,
          },
        ]
      : []),
    { label: common.willConfirm, value: scopeText(designation.scope) },
    { label: common.legalBasis, value: designation.legalBasis },
    ...(designation.legalReference
      ? [{ label: common.legalReference, value: designation.legalReference }]
      : []),
    ...provenanceItems(designation),
  ]

  return (
    <div className="flex flex-col gap-6 p-6">
      <PageHeader
        crumbs={[
          { label: designationCopy.list.group },
          { label: designationCopy.list.crumb, href: DESIGNATIONS_ROUTE },
          { label: organisation },
        ]}
        title={copy.title}
      />
      {sample ? <MockPreview /> : null}

      {notice ? (
        <AuthAlert
          variant={notice.tone}
          message={notice.text}
          onDismiss={() => setNotice(null)}
        />
      ) : null}

      <Panel>
        <div className="relative z-[4] flex flex-col gap-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <span className="text-bhutanndi-faint font-bhutanndi-mono text-[10px] tracking-[0.16em] uppercase">
                {copy.kicker}
              </span>
              <h2 className="font-display text-bhutanndi-strong m-0 text-[18px] font-semibold">
                {organisation}
              </h2>
            </div>
            <StageBadge designation={designation} />
          </div>

          <p className="text-bhutanndi-body m-0 max-w-[70ch] text-[14.5px] leading-[1.6]">
            {copy.means(organisation, entityTypesText(designation.scope))}
          </p>

          <DetailList items={details} />

          <StageNotes
            designation={designation}
            onChange={onChange}
            reader={reader}
          />

          {(stage === 'AWAITING_OWNERSHIP' ||
            stage === 'AWAITING_AUTHORITY' ||
            stage === 'AWAITING_ACTIVATION') &&
          !onInvitation &&
          mode === 'idle' ? (
            <p className="text-bhutanndi-muted m-0 text-[13.5px] leading-[1.55]">
              {copy.notOn(organisation)}
            </p>
          ) : null}

          {needsIdentity &&
          !onInvitation &&
          !mine &&
          stage === 'AWAITING_APPROVAL' ? (
            <IdentityRequired action="designate" />
          ) : null}

          {mode === 'refusing' ? (
            <ReasonPanel
              title={copy.refuseTitle}
              help={copy.refuseHelp}
              submitLabel={copy.refuseSubmit}
              cancelLabel={copy.cancel}
              busy={busy === 'refuse'}
              onCancel={() => setMode('idle')}
              onSubmit={(reason) =>
                void run(
                  'refuse',
                  () => decisions.refuse(designation.id, reason),
                  () => done(copy.refused),
                )
              }
            />
          ) : null}
          {mode === 'asking' ? (
            <ReasonPanel
              title={copy.askTitle}
              help={copy.askHelp}
              submitLabel={copy.askSubmit}
              cancelLabel={copy.cancel}
              busy={busy === 'ask'}
              onCancel={() => setMode('idle')}
              onSubmit={(question) =>
                void run(
                  'ask',
                  () => decisions.ask(designation.id, question),
                  () => done(copy.asked),
                )
              }
            />
          ) : null}
          {mode === 'replying' ? (
            <ReasonPanel
              title={copy.replyTitle}
              help={copy.replyHelp}
              submitLabel={copy.replySubmit}
              cancelLabel={copy.cancel}
              busy={busy === 'reply'}
              onCancel={() => setMode('idle')}
              onSubmit={(answer) =>
                void run(
                  'reply',
                  () => decisions.reply(designation.id, answer),
                  () => done(copy.replied),
                )
              }
            />
          ) : null}
          {mode === 'withdrawing' ? (
            <ReasonPanel
              title={common.reasonLabel}
              help={
                stage === 'AWAITING_OWNERSHIP'
                  ? (designation.ownershipUnknown
                      ? copy.withdrawMayCancelInvitation
                      : copy.withdrawCancelsInvitation)(official)
                  : copy.withdrawHelp
              }
              submitLabel={copy.withdraw}
              cancelLabel={copy.cancel}
              busy={busy === 'withdraw'}
              onCancel={() => setMode('idle')}
              onSubmit={(reason) =>
                void run(
                  'withdraw',
                  () => decisions.withdraw(designation.id, reason),
                  () => done(copy.withdrawn),
                )
              }
            />
          ) : null}

          {mode === 'idle' &&
          designation.status === 'PENDING' &&
          !onInvitation ? (
            <div className="flex flex-wrap items-center gap-2.5">
              {stage === 'AWAITING_APPROVAL' &&
              !loadingAccount &&
              (mine || (mayDecide && !needsIdentity)) ? (
                <>
                  <GradientButton
                    type="button"
                    disabled={mine || busy !== null}
                    onClick={() => setConfirming(true)}
                    aria-describedby={mine ? 'approve-unavailable' : undefined}
                  >
                    {copy.approve}
                  </GradientButton>
                  <HairlineButton
                    type="button"
                    disabled={mine || busy !== null}
                    onClick={() => setMode('refusing')}
                  >
                    {copy.refuse}
                  </HairlineButton>
                  {mine ? null : (
                    <HairlineButton
                      type="button"
                      disabled={busy !== null}
                      onClick={() => setMode('asking')}
                    >
                      {copy.ask}
                    </HairlineButton>
                  )}
                </>
              ) : null}
              {canReply ? (
                <HairlineButton
                  type="button"
                  disabled={busy !== null}
                  onClick={() => setMode('replying')}
                >
                  {copy.reply}
                </HairlineButton>
              ) : null}
              {stage === 'AWAITING_OWNERSHIP' && !sample ? (
                <HairlineButton
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void resend()}
                >
                  {busy === 'resend' ? copy.resending : copy.resendEmail}
                </HairlineButton>
              ) : null}
              {/* Before approval only the proposer takes it back; anyone else
                  refuses it. */}
              {stage !== 'AWAITING_APPROVAL' || mine ? (
                <HairlineButton
                  type="button"
                  disabled={busy !== null}
                  onClick={() => setMode('withdrawing')}
                >
                  {stage === 'AWAITING_APPROVAL'
                    ? copy.withdrawIt
                    : copy.withdraw}
                </HairlineButton>
              ) : null}
              {mine && stage === 'AWAITING_APPROVAL' ? (
                <span
                  id="approve-unavailable"
                  className="text-bhutanndi-faint text-[12.5px]"
                >
                  {copy.approveUnavailable}
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
      </Panel>

      <ApproveDialog
        designation={designation}
        open={confirming}
        busy={busy === 'approve'}
        onOpenChange={(open) => {
          if (busy !== 'approve') {
            setConfirming(open)
          }
        }}
        onConfirm={() =>
          void run('approve', () => decisions.approve(designation.id), approved)
        }
      />
    </div>
  )
}

export function DesignationReviewView({
  id,
}: {
  id: string
}): React.JSX.Element {
  const state = useDesignation(id)
  return (
    <DesignationGate state={state} backHref={DESIGNATIONS_ROUTE}>
      {(designation) => (
        <ReviewBody designation={designation} onChange={state.set} />
      )}
    </DesignationGate>
  )
}
