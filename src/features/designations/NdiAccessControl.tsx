'use client'

import type { Designation, DesignationProblem } from './designationContract'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import React, { useState } from 'react'
import { returnAfterConfirming, useMockPreview } from './MockPreview'

import { AuthAlert } from '@/components/bhutanndi/ui/AuthAlert'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import Link from 'next/link'
import { confirmIdentityHref } from '@/features/identity/identityConfirmation'
import { designationCopy } from '@/config/copy/designations'
import { hardNavigate } from '@/utils/navigation'
import { messageFor } from './DesignationParts'
import { selectSelectedOrgRoles } from '@/lib/orgSlice'
import { useAppSelector } from '@/lib/hooks'
import { useAuthorityDecisions } from './useAuthorityDesignations'

const copy = designationCopy.ndiAccess

const MEMBERS_ROUTE = '/users'

type Change = 'remove' | 'restore'

function accessMessage(problem: DesignationProblem): string {
  switch (problem) {
    case 'WRONG_STATE':
      return copy.alreadyChanged
    case 'NOT_ALLOWED':
      return copy.notOwner
    default:
      return messageFor(problem)
  }
}

/**
 * NDI's service account, on SCR-DSG-05: what it can do, and the owner's way to
 * remove it (FLOW-ORG-03 A3) or turn it back on (A4). NDI is a member of the
 * organisation, so a change covers all of its designations.
 */
export function NdiAccessControl({
  designation,
  onChange,
  onStale,
}: {
  designation: Designation
  onChange: (next: Designation) => void
  /** A refused or failed change: what is on screen may be out of date. */
  onStale: () => void
}): React.JSX.Element {
  const preview = useMockPreview()
  const decisions = useAuthorityDecisions()
  const roles = useAppSelector(selectSelectedOrgRoles)
  // Kept while the pop-up closes, so it doesn't turn into the other question.
  const [asking, setAsking] = useState<Change>('remove')
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [identityNeeded, setIdentityNeeded] = useState(false)

  const removed = designation.ndiAccess === 'REMOVED'
  const change: Change = removed ? 'restore' : 'remove'
  // Any owner, unlike accepting, which for Kind E is the named official's.
  const isOwner = preview.sample
    ? preview.role === 'OWNER'
    : (roles?.includes('owner') ?? false)
  const identityConfirmed = preview.sample
    ? preview.identityConfirmed
    : (designation.viewer?.identityConfirmed ?? false)
  // Only turning it back on needs a confirmed identity.
  const confirmFirst = removed && (identityNeeded || !identityConfirmed)

  const run = async (): Promise<void> => {
    setBusy(true)
    setProblem(null)
    setDone(null)
    const call =
      asking === 'remove'
        ? decisions.removeNdiAccess
        : decisions.restoreNdiAccess
    const result = await call(designation.id)
    setBusy(false)
    setOpen(false)
    if (result.ok) {
      setDone(copy[asking].done)
      onChange(result.value)
      return
    }
    if (result.problem === 'IDENTITY_NOT_CONFIRMED') {
      setIdentityNeeded(true)
      return
    }
    setProblem(accessMessage(result.problem))
    onStale()
  }

  return (
    <section
      className="border-bhutanndi-grid flex flex-col gap-2.5 rounded-xl border bg-[rgb(var(--bhutanndi-tint)/0.04)] px-4 py-3.5"
      aria-label={copy.heading}
    >
      <p className="text-bhutanndi-muted font-bhutanndi-mono m-0 text-[10px] tracking-[0.16em] uppercase">
        {copy.heading}
      </p>
      {/* Just changed: the outcome, in place of the status it would repeat. */}
      {done ? (
        <AuthAlert
          variant="success"
          message={done}
          onDismiss={() => setDone(null)}
        />
      ) : (
        <p className="text-bhutanndi-body m-0 text-[13.5px] leading-[1.6]">
          {!removed
            ? copy.present
            : isOwner
              ? copy.removed
              : copy.removedReadOnly}
        </p>
      )}
      {problem ? (
        <AuthAlert
          variant="danger"
          message={problem}
          onDismiss={() => setProblem(null)}
        />
      ) : null}

      {!isOwner ? (
        <p className="text-bhutanndi-muted m-0 text-[13px]">{copy.notOwner}</p>
      ) : confirmFirst ? (
        <div role="status" className="flex flex-col items-start gap-2.5">
          <p className="text-bhutanndi-strong m-0 text-[13.5px] font-medium">
            {copy.identityNeeded}
          </p>
          <HairlineButton
            onClick={() =>
              hardNavigate(
                confirmIdentityHref(
                  returnAfterConfirming(),
                  'restore-ndi-access',
                ),
              )
            }
          >
            {copy.confirmIdentity}
          </HairlineButton>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <HairlineButton
            onClick={() => {
              setAsking(change)
              setOpen(true)
            }}
          >
            {copy[change].open}
          </HairlineButton>
          <Link
            href={MEMBERS_ROUTE}
            className="ndi-plainlink text-bhutanndi-accent text-[12.5px] font-medium"
          >
            {copy.membersList}
          </Link>
        </div>
      )}

      <Dialog
        open={open}
        onOpenChange={(next) => (busy ? undefined : setOpen(next))}
      >
        {/* Above the Studio top bar (z-60) and sidebar (z-55). */}
        <DialogContent className="z-[70] max-w-lg" overlayClassName="z-[70]">
          <DialogHeader>
            <DialogTitle>{copy[asking].title}</DialogTitle>
            <DialogDescription>{copy[asking].lead}</DialogDescription>
          </DialogHeader>
          <ul className="text-bhutanndi-body m-0 flex list-disc flex-col gap-1.5 pl-5 text-[13.5px] leading-[1.6]">
            {copy[asking].consequences.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <DialogFooter className="flex flex-wrap gap-3">
            <HairlineButton disabled={busy} onClick={() => setOpen(false)}>
              {copy.cancel}
            </HairlineButton>
            <GradientButton
              type="button"
              disabled={busy}
              onClick={() => void run()}
            >
              {busy ? copy[asking].working : copy[asking].confirm}
            </GradientButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}
