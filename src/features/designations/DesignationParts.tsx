'use client'

/** Pieces the designation screens share, so the same thing reads the same everywhere. */

import {
  type Designation,
  type DesignationProblem,
  MOCK_SELF_ID,
  type Person,
  type ScopePair,
  isListingProblem,
  scopeLine,
  shortDate,
  stageOf,
} from './designationContract'
import {
  FIELD_BLOCK_CLASS,
  FIELD_CLASS,
  LABEL_CLASS,
} from '@/components/bhutanndi/ui/formStyles'
import React, { useState } from 'react'
import { designationCopy, stageLabel } from '@/config/copy/designations'

import { EmptyState } from '@/components/bhutanndi/ui/EmptyState'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import Link from 'next/link'
import type { Loaded } from './useDesignations'
import Loader from '@/components/Loader'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import { StatusPill } from '@/components/bhutanndi/ui/StatusPill'
import { useRouter } from 'next/navigation'

const { common } = designationCopy

/** The platform refuses a longer reason. */
const MAX_REASON = 2000

/** Where a designation stands, as a word. A stopped one says so. */
function standingOf(designation: Designation): string {
  const { activation, heldBack, ownershipUnknown, stop } = designation
  const stage = stageOf(designation)
  if (stage === 'ACTIVE' && stop) {
    return designationCopy.stopped
  }
  if (stage === 'AWAITING_ACTIVATION') {
    if (heldBack && isListingProblem(heldBack)) {
      return designationCopy.notListed
    }
    // Without results, it isn't known that a check fails.
    return heldBack || !activation
      ? designationCopy.notSwitchedOn
      : stageLabel(stage)
  }
  // Which of the two it waits for isn't known.
  return stageLabel(
    stage === 'AWAITING_OWNERSHIP' && ownershipUnknown
      ? 'AWAITING_AUTHORITY'
      : stage,
  )
}

export function StageBadge({
  designation,
}: {
  designation: Designation
}): React.JSX.Element {
  return <StatusPill status={standingOf(designation)} />
}

/**
 * The scope as a list, in the same words on every screen that shows one, so
 * what was approved is recognisably what was accepted (UX-EW-02 §3.4).
 */
export function ScopeList({
  scope,
}: {
  scope: ScopePair[]
}): React.JSX.Element {
  return (
    <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
      {scope.map((pair) => (
        <li
          key={`${pair.entityType}|${pair.credentialType}`}
          className="text-bhutanndi-body text-[14px] leading-[1.5]"
        >
          {scopeLine(pair)}
        </li>
      ))}
    </ul>
  )
}

/** An authority never sees "You", or a blank, for an NDI administrator. */
export function personName(
  person: Person,
  viewer: 'admin' | 'authority' = 'admin',
): string {
  if (viewer === 'authority' && (person.id === MOCK_SELF_ID || !person.name)) {
    return common.anNdiAdministrator
  }
  return person.name
}

/** Who did what, and when: the same rows on every screen. */
export function provenanceItems(
  designation: Designation,
  viewer: 'admin' | 'authority' = 'admin',
): { label: string; value: string }[] {
  const nameOf = (person: Person): string => personName(person, viewer)
  const items: { label: string; value: string }[] = [
    {
      label: common.proposedBy,
      value: common.on(
        nameOf(designation.proposedBy),
        shortDate(designation.proposedAt),
      ),
    },
  ]
  if (designation.approvedBy) {
    items.push({
      label: common.approvedBy,
      value: common.on(
        nameOf(designation.approvedBy),
        shortDate(designation.approvedAt),
      ),
    })
  }
  if (designation.acceptedBy) {
    items.push({
      label: common.accepted,
      value: common.on(
        designation.acceptedBy.name,
        shortDate(designation.acceptedAt),
      ),
    })
  }
  return items
}

const NOT_ALLOWED = {
  admin: common.notAllowedAdmin,
  authority: common.notAllowed,
  official: common.notAllowedOfficial,
}

/** What a failed change says. `official` is for a decision only they can make. */
export function messageFor(
  problem: DesignationProblem,
  viewer: 'admin' | 'authority' | 'official' = 'authority',
): string {
  switch (problem) {
    case 'WRONG_STATE':
      return common.wrongState
    case 'NOT_ALLOWED':
      return NOT_ALLOWED[viewer]
    case 'SELF_APPROVAL':
      return designationCopy.review.selfApproval
    case 'IDENTITY_NOT_CONFIRMED':
      return common.identityNeeded
    case 'PROTECTED_ORGANISATION':
      return common.protectedOrganisation
    case 'INVALID':
      return common.invalid
    case 'NDI_NOT_ACCEPTED':
      return common.ndiNotAccepted
    case 'NDI_NOT_READY':
      return common.ndiNotReady
    case 'ALREADY_RUNNING':
      return designationCopy.activation.alreadyRunning
    case 'CHECKS_UNREAD':
      return designationCopy.activation.checksUnread
    case 'UNKNOWN_OUTCOME':
      return designationCopy.activation.unknownOutcome
    default:
      return common.unreachable
  }
}

/** Nothing to show: refused to this account, or the platform can't be reached. */
export function CouldNotRead({
  state,
}: {
  state: Pick<Loaded<unknown>, 'problem' | 'reload'>
}): React.JSX.Element {
  if (state.problem === 'NOT_ALLOWED') {
    return (
      <Panel>
        <EmptyState
          icon="shieldAlert"
          title={common.notVisibleTitle}
          message={common.notVisibleMessage}
        />
      </Panel>
    )
  }
  return (
    <Panel>
      <EmptyState
        icon="shieldAlert"
        title={common.couldntLoad}
        message={common.unreachable}
        action={
          <HairlineButton type="button" onClick={state.reload}>
            {common.retry}
          </HairlineButton>
        }
      />
    </Panel>
  )
}

/**
 * The loading, not-found and could-not-load states of a screen that shows one
 * designation. Renders its children once there is one.
 */
export function DesignationGate({
  state,
  backHref,
  children,
}: {
  state: Loaded<Designation>
  backHref: string
  children: (designation: Designation) => React.ReactNode
}): React.JSX.Element {
  if (state.loading && !state.data) {
    return (
      <div className="flex justify-center p-10">
        <Loader />
      </div>
    )
  }
  if (!state.data && state.problem === 'NOT_FOUND') {
    return (
      <Panel>
        <EmptyState
          icon="fileText"
          title={common.notFoundTitle}
          message={common.notFoundMessage}
          action={
            <Link href={backHref} className="ndi-plainlink underline">
              {common.backToList}
            </Link>
          }
        />
      </Panel>
    )
  }
  if (!state.data) {
    return <CouldNotRead state={state} />
  }
  return <>{children(state.data)}</>
}

/**
 * Asks for a reason before a decision that needs one: refusing, withdrawing,
 * declining, or asking a question. The reason is carried to whoever is told.
 */
export function ReasonPanel({
  title,
  help,
  submitLabel,
  cancelLabel,
  busy,
  onSubmit,
  onCancel,
}: {
  title: string
  help: string
  submitLabel: string
  cancelLabel: string
  busy: boolean
  onSubmit: (reason: string) => void
  onCancel: () => void
}): React.JSX.Element {
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)

  const submit = (): void => {
    const value = text.trim()
    if (!value) {
      setError(common.reasonRequired)
      return
    }
    onSubmit(value)
  }

  return (
    <div className="border-bhutanndi-grid relative z-[4] flex flex-col gap-3 rounded-xl border bg-[var(--bhutanndi-fill-sunk)] px-4 py-4">
      <div className={FIELD_BLOCK_CLASS}>
        <label className={LABEL_CLASS} htmlFor="designation-reason">
          {title}
        </label>
        <textarea
          id="designation-reason"
          rows={3}
          maxLength={MAX_REASON}
          value={text}
          disabled={busy}
          onChange={(e) => {
            setText(e.target.value)
            setError(null)
          }}
          className={`${FIELD_CLASS} min-h-[84px] py-3`}
          aria-invalid={error ? true : undefined}
        />
        <span className="text-bhutanndi-faint text-[12.5px]">{help}</span>
        {error ? (
          <span
            role="alert"
            className="text-[12.5px]"
            style={{ color: 'var(--bhutanndi-text-danger)' }}
          >
            {error}
          </span>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <GradientButton type="button" disabled={busy} onClick={submit}>
          {submitLabel}
        </GradientButton>
        <HairlineButton type="button" disabled={busy} onClick={onCancel}>
          {cancelLabel}
        </HairlineButton>
      </div>
    </div>
  )
}

/** Says what a decision does, in plain terms, before it is taken. No reason asked. */
export function ReasonlessConfirm({
  title,
  message,
  submitLabel,
  cancelLabel,
  busy,
  onConfirm,
  onCancel,
}: {
  title: string
  message: string
  submitLabel: string
  cancelLabel: string
  busy: boolean
  onConfirm: () => void
  onCancel: () => void
}): React.JSX.Element {
  return (
    <div className="border-bhutanndi-grid relative z-[4] flex flex-col gap-3 rounded-xl border bg-[var(--bhutanndi-fill-sunk)] px-4 py-4">
      <p className="text-bhutanndi-strong m-0 text-[14px] font-semibold">
        {title}
      </p>
      <p className="text-bhutanndi-body m-0 text-[13.5px] leading-[1.6]">
        {message}
      </p>
      <div className="flex flex-wrap items-center gap-2.5">
        <GradientButton type="button" disabled={busy} onClick={onConfirm}>
          {submitLabel}
        </GradientButton>
        <HairlineButton type="button" disabled={busy} onClick={onCancel}>
          {cancelLabel}
        </HairlineButton>
      </div>
    </div>
  )
}

/**
 * A stage note that leads somewhere: the message, and a real button for the
 * next step. A link inside a sentence is too easy to miss when the checks are
 * what the administrator has to act on.
 */
export function ChecksCallout({
  message,
  label,
  href,
  urgent = false,
}: {
  message: string
  label: string
  href: string
  urgent?: boolean
}): React.JSX.Element {
  const router = useRouter()
  return (
    <div
      className="border-bhutanndi-grid flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-xl border px-4 py-3.5"
      style={
        urgent ? { borderColor: 'var(--bhutanndi-text-warning, #d9a441)' } : {}
      }
    >
      <p className="text-bhutanndi-body m-0 max-w-[60ch] flex-1 text-[13.5px] leading-[1.55]">
        {message}
      </p>
      {urgent ? (
        <GradientButton type="button" onClick={() => router.push(href)}>
          {label}
        </GradientButton>
      ) : (
        <HairlineButton type="button" onClick={() => router.push(href)}>
          {label}
        </HairlineButton>
      )}
    </div>
  )
}
