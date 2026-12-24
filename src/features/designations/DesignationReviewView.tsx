'use client'

import {
  ChecksCallout,
  DesignationGate,
  ReasonPanel,
  StageBadge,
  messageFor,
  provenanceItems,
} from './DesignationParts'
import {
  type Designation,
  type DesignationResult,
  entityTypesText,
  isProposer,
  scopeText,
  shortDate,
  singularChoice,
  stageOf,
} from './designationContract'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  HandoverDeclined,
  OwnershipSampleControls,
} from './DesignationHandover'
import React, { useState } from 'react'
import {
  approveDesignation,
  askAboutDesignation,
  refuseDesignation,
  withdrawDesignation,
} from './designationApi'

import { AuthAlert } from '@/components/bhutanndi/ui/AuthAlert'
import { DESIGNATIONS_ROUTE } from './DesignationsListView'
import { DetailList } from '@/components/bhutanndi/ui/DetailList'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import { Icon } from '@/components/bhutanndi/ui/icons'
import { MockPreview } from './MockPreview'
import { PageHeader } from '@/components/bhutanndi/ui/PageHeader'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import { designationCopy } from '@/config/copy/designations'
import { useDesignation } from './useDesignations'
import { usePlatformAccount } from '@/features/platformInvitations/usePlatformAccount'

const copy = designationCopy.review
const { common } = designationCopy

type Mode = 'idle' | 'refusing' | 'asking' | 'withdrawing'
type Busy = 'approve' | 'refuse' | 'ask' | 'withdraw' | null

interface Notice {
  tone: 'success' | 'danger'
  text: string
}

const note =
  'border-bhutanndi-grid text-bhutanndi-body m-0 rounded-xl border px-4 py-3 text-[13.5px] leading-[1.55]'

/** Why a designation ended, in the words of whoever ended it. */
function endedNotice(designation: Designation): string {
  const who = designation.withdrawnBy?.name ?? 'Someone'
  const reason = designation.withdrawReason ?? ''
  if (designation.declinedByAuthority) {
    return copy.declinedByAuthority(who, reason)
  }
  // An approver's refusal (E12) comes from a second administrator before
  // approval; any other ending is an administrator withdrawing it (A3).
  const refused =
    designation.approvedBy === null &&
    designation.withdrawnBy?.id !== designation.proposedBy.id
  return refused ? copy.refusedBy(who, reason) : copy.withdrawnNotice(reason)
}

/** The confirmation before the one decision that can't be taken back. */
function ApproveDialog({
  designation,
  open,
  busy,
  onOpenChange,
  onConfirm,
}: {
  designation: Designation
  open: boolean
  busy: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}): React.JSX.Element {
  const organisation = designation.organisation.name
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="z-[70]">
        <DialogHeader>
          <DialogTitle>{copy.approveTitle(organisation)}</DialogTitle>
          <DialogDescription>
            {copy.approveBody(organisation, singularChoice(designation.scope))}
          </DialogDescription>
        </DialogHeader>
        <div className="border-bhutanndi-grid flex flex-col gap-2 rounded-xl border px-4 py-3">
          <p className="text-bhutanndi-faint font-bhutanndi-mono m-0 text-[10px] tracking-[0.16em] uppercase">
            {copy.stopsHeading}
          </p>
          <ul className="text-bhutanndi-body m-0 flex list-disc flex-col gap-1.5 pl-5 text-[13.5px] leading-[1.55]">
            {copy.stops(organisation).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
        <DialogFooter>
          <HairlineButton
            type="button"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            {copy.cancel}
          </HairlineButton>
          <GradientButton type="button" disabled={busy} onClick={onConfirm}>
            {busy ? copy.approving : copy.approveConfirm}
          </GradientButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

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
  const mayDecide = !loadingAccount && !mine && account?.isRootAccount !== true
  const organisation = designation.organisation.name

  const run = async (
    kind: Exclude<Busy, null>,
    call: () => Promise<DesignationResult<Designation>>,
    success: string,
  ): Promise<void> => {
    setBusy(kind)
    setNotice(null)
    const result = await call()
    setBusy(null)
    setConfirming(false)
    if (!result.ok) {
      setNotice({ tone: 'danger', text: messageFor(result.problem) })
      return
    }
    setMode('idle')
    setNotice({ tone: 'success', text: success })
    onChange(result.value)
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
      <MockPreview />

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

          {designation.infoRequest ? (
            <p className={note}>
              {copy.askedBy(
                designation.infoRequest.by.name,
                designation.infoRequest.question,
              )}
            </p>
          ) : null}

          {stage === 'AWAITING_APPROVAL' && !loadingAccount ? (
            mine ? (
              // E7: in place of a working control, never after pressing it.
              <div className={`${note} flex items-start gap-2.5`}>
                <Icon name="lock" size={16} strokeWidth={2} />
                <span>
                  {copy.selfApproval}{' '}
                  {copy.canApprove(designation.approvers.join(' and '))}
                </span>
              </div>
            ) : mayDecide ? (
              <p className={note}>{copy.guidance(organisation)}</p>
            ) : (
              <p className={note}>{copy.notAdmin}</p>
            )
          ) : null}

          {stage === 'AWAITING_OWNERSHIP' ? (
            <>
              <p className={note}>
                {copy.waitingForOwnership(
                  designation.official?.name ?? designation.ownerName,
                  organisation,
                  shortDate(designation.approvedAt),
                )}
              </p>
              <OwnershipSampleControls
                designation={designation}
                onChange={onChange}
              />
            </>
          ) : null}

          {stage === 'AWAITING_AUTHORITY' ? (
            <p className={note}>{copy.waiting(organisation)}</p>
          ) : null}

          {stage === 'AWAITING_ACTIVATION' ? (
            <ChecksCallout
              urgent
              message={copy.checksFailing}
              label={copy.seeFailedChecks}
              href={`${DESIGNATIONS_ROUTE}/${designation.id}/activation`}
            />
          ) : null}

          {stage === 'ACTIVE' ? (
            <ChecksCallout
              message={copy.designatedNote(shortDate(designation.activatedAt))}
              label={copy.seeChecks}
              href={`${DESIGNATIONS_ROUTE}/${designation.id}/activation`}
            />
          ) : null}

          {stage === 'WITHDRAWN' && designation.ownershipDeclinedAt ? (
            <HandoverDeclined designation={designation} />
          ) : null}

          {stage === 'WITHDRAWN' && !designation.ownershipDeclinedAt ? (
            <div className="flex flex-col gap-1.5">
              <p className={note}>{endedNotice(designation)}</p>
              <p className="text-bhutanndi-muted m-0 text-[13px]">
                {copy.ended}
              </p>
            </div>
          ) : null}

          {designation.delistedAt ? (
            <p className={note}>{copy.delisted(organisation)}</p>
          ) : null}

          {(stage === 'AWAITING_OWNERSHIP' ||
            stage === 'AWAITING_AUTHORITY' ||
            stage === 'AWAITING_ACTIVATION') &&
          mode === 'idle' ? (
            <p className="text-bhutanndi-muted m-0 text-[13.5px] leading-[1.55]">
              {copy.notOn(organisation)}
            </p>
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
                  () => refuseDesignation(designation.id, reason),
                  copy.refused,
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
                  () => askAboutDesignation(designation.id, question),
                  copy.asked,
                )
              }
            />
          ) : null}
          {mode === 'withdrawing' ? (
            <ReasonPanel
              title={common.reasonLabel}
              help={
                stage === 'AWAITING_OWNERSHIP'
                  ? copy.withdrawCancelsInvitation(
                      designation.official?.name ?? designation.ownerName,
                    )
                  : copy.withdrawHelp
              }
              submitLabel={copy.withdraw}
              cancelLabel={copy.cancel}
              busy={busy === 'withdraw'}
              onCancel={() => setMode('idle')}
              onSubmit={(reason) =>
                void run(
                  'withdraw',
                  () => withdrawDesignation(designation.id, reason),
                  copy.withdrawn,
                )
              }
            />
          ) : null}

          {mode === 'idle' && designation.status === 'PENDING' ? (
            <div className="flex flex-wrap items-center gap-2.5">
              {stage === 'AWAITING_APPROVAL' &&
              !loadingAccount &&
              (mine || mayDecide) ? (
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
          void run(
            'approve',
            () => approveDesignation(designation.id),
            designation.kind === 'E' && designation.official
              ? copy.approvedOwnership(designation.official.name, organisation)
              : copy.approved(organisation),
          )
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
