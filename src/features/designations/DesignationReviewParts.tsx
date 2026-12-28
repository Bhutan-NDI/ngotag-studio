'use client'

/** Pieces of SCR-DSG-02: the confirmation, and what each stage says. */

import {
  type Designation,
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

import { ChecksCallout } from './DesignationParts'
import { DESIGNATIONS_ROUTE } from './DesignationsListView'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import { Icon } from '@/components/bhutanndi/ui/icons'
import React from 'react'
import { designationCopy } from '@/config/copy/designations'
import { isSampleId } from './platformDesignation'
import { useRouter } from 'next/navigation'

const copy = designationCopy.review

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
    designation.refused ??
    (designation.approvedBy === null &&
      designation.withdrawnBy?.id !== designation.proposedBy.id)
  return refused ? copy.refusedBy(who, reason) : copy.withdrawnNotice(reason)
}

/** The confirmation before the one decision that can't be taken back. */
export function ApproveDialog({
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

/** Who is reading, for what the approval stage tells them. */
export type Reader = 'unknown' | 'proposer' | 'approver' | 'other'

const APPROVAL_NOTES: Record<
  Exclude<Reader, 'unknown' | 'proposer'>,
  (organisation: string) => string
> = {
  approver: copy.guidance,
  other: () => copy.notAdmin,
}

function InfoRequestNote({
  designation,
}: {
  designation: Designation
}): React.JSX.Element | null {
  const { infoRequest } = designation
  if (!infoRequest) {
    return null
  }
  return (
    <div className={`${note} flex flex-col gap-1.5`}>
      <span>{copy.askedBy(infoRequest.by.name, infoRequest.question)}</span>
      {infoRequest.answer ? (
        <span>
          {copy.answeredBy(designation.proposedBy.name, infoRequest.answer)}
        </span>
      ) : null}
    </div>
  )
}

/** Kind N is approved and accepted on its invitation: the platform refuses it here. */
function OnInvitationNote({
  approving,
  organisation,
}: {
  approving: boolean
  organisation: string
}): React.JSX.Element {
  const router = useRouter()
  return (
    <div className="flex flex-col items-start gap-2.5">
      <p className={note}>
        {approving
          ? copy.onInvitation
          : copy.invitationUnanswered(organisation)}
      </p>
      <HairlineButton
        type="button"
        onClick={() =>
          router.push(
            approving ? '/platform/approvals' : '/platform/invitations',
          )
        }
      >
        {approving ? copy.openApprovals : copy.openInvitations}
      </HairlineButton>
    </div>
  )
}

function ApprovalNote({
  designation,
  reader,
}: {
  designation: Designation
  reader: Reader
}): React.JSX.Element | null {
  if (reader === 'unknown') {
    return null
  }
  if (reader !== 'proposer') {
    return (
      <p className={note}>
        {APPROVAL_NOTES[reader](designation.organisation.name)}
      </p>
    )
  }
  // E7: in place of a working control, never after pressing it.
  return (
    <div className={`${note} flex items-start gap-2.5`}>
      <Icon name="lock" size={16} strokeWidth={2} />
      <span>
        {copy.selfApproval}{' '}
        {designation.approvers.length > 0
          ? copy.canApprove(designation.approvers.join(' and '))
          : copy.anyoneElseCanApprove}
      </span>
    </div>
  )
}

/** The checks, and the way to them. Only a sample's results are known here. */
function ChecksNote({
  designation,
}: {
  designation: Designation
}): React.JSX.Element {
  const active = stageOf(designation) === 'ACTIVE'
  const sample = isSampleId(designation.id)
  const message = active
    ? copy.designatedNote(shortDate(designation.activatedAt))
    : sample
      ? copy.checksFailing
      : copy.awaitingChecks
  return (
    <ChecksCallout
      urgent={!active}
      message={message}
      label={active || !sample ? copy.seeChecks : copy.seeFailedChecks}
      href={`${DESIGNATIONS_ROUTE}/${designation.id}/activation`}
    />
  )
}

function StageNote({
  designation,
  onChange,
  reader,
}: {
  designation: Designation
  onChange: (next: Designation) => void
  reader: Reader
}): React.JSX.Element | null {
  const stage = stageOf(designation)
  const organisation = designation.organisation.name
  const sample = isSampleId(designation.id)
  // Once accepted, what is left is the checks, as for any other.
  const approving = stage === 'AWAITING_APPROVAL'
  if (
    !sample &&
    designation.kind === 'N' &&
    (approving || stage === 'AWAITING_AUTHORITY')
  ) {
    return (
      <OnInvitationNote approving={approving} organisation={organisation} />
    )
  }
  switch (stage) {
    case 'AWAITING_APPROVAL':
      return <ApprovalNote designation={designation} reader={reader} />
    case 'AWAITING_OWNERSHIP': {
      const line = designation.ownershipUnknown
        ? copy.waitingForOfficial
        : copy.waitingForOwnership
      return (
        <>
          <p className={note}>
            {line(
              designation.official?.name ?? designation.ownerName,
              organisation,
              shortDate(designation.approvedAt),
            )}
          </p>
          {sample ? (
            <OwnershipSampleControls
              designation={designation}
              onChange={onChange}
            />
          ) : null}
        </>
      )
    }
    case 'AWAITING_AUTHORITY':
      return <p className={note}>{copy.waiting(organisation)}</p>
    case 'WITHDRAWN':
      return designation.ownershipDeclinedAt ? (
        <HandoverDeclined designation={designation} />
      ) : (
        <div className="flex flex-col gap-1.5">
          <p className={note}>{endedNotice(designation)}</p>
          <p className="text-bhutanndi-muted m-0 text-[13px]">{copy.ended}</p>
        </div>
      )
    default:
      return <ChecksNote designation={designation} />
  }
}

/** What there is to know before deciding: whose move it is, and what was asked. */
export function StageNotes(props: {
  designation: Designation
  onChange: (next: Designation) => void
  reader: Reader
}): React.JSX.Element {
  const { designation } = props
  const { organisation } = designation
  return (
    <>
      {designation.organisationUnnamed && organisation.id ? (
        <p className={note}>{copy.unnamed(organisation.id)}</p>
      ) : null}
      <InfoRequestNote designation={designation} />
      <StageNote {...props} />
      {designation.delistedAt ? (
        <p className={note}>{copy.delisted(organisation.name)}</p>
      ) : null}
    </>
  )
}
