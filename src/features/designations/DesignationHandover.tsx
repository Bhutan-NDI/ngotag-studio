'use client'

import { type Designation, type DesignationResult } from './designationContract'
import React, { useState } from 'react'
import { declineOwnershipSample, takeOwnershipSample } from './designationApi'

import { AuthAlert } from '@/components/bhutanndi/ui/AuthAlert'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import { PROPOSAL_ROUTE } from './DesignationAuthoritySection'
import { PROPOSE_ROUTE } from './DesignationsListView'
import { designationCopy } from '@/config/copy/designations'
import { messageFor } from './DesignationParts'
import { useRouter } from 'next/navigation'

const copy = designationCopy.review

const note =
  'border-bhutanndi-grid text-bhutanndi-body m-0 rounded-xl border px-4 py-3 text-[13.5px] leading-[1.55]'

const officialOf = (designation: Designation): string =>
  designation.official?.name ?? designation.ownerName

/**
 * SCR-DSG-02, "Handover declined" (FLOW-ORG-02 E14): the official declined to
 * take ownership, so the designation ended and the organisation is as it was.
 * "Propose again" starts a new proposal from this one, with a new official.
 */
export function HandoverDeclined({
  designation,
}: {
  designation: Designation
}): React.JSX.Element {
  const router = useRouter()
  return (
    <div className="flex flex-col gap-2.5">
      <p className={note}>
        {copy.handoverDeclined(
          officialOf(designation),
          designation.organisation.name,
        )}
      </p>
      <p className="text-bhutanndi-muted m-0 text-[13px]">
        {copy.handoverDeclinedNote}
      </p>
      <div>
        <HairlineButton
          type="button"
          onClick={() =>
            router.push(
              `${PROPOSE_ROUTE}?from=${encodeURIComponent(designation.id)}`,
            )
          }
        >
          {copy.proposeAgain}
        </HairlineButton>
      </div>
    </div>
  )
}

/**
 * DUMMY, sample only. On the platform the official answers the OWNER
 * invitation on their side; here an administrator can play their part so a
 * sample moves past "Waiting for ownership". Delete at API integration, with
 * the two sample functions in designationApi.ts.
 */
export function OwnershipSampleControls({
  designation,
  onChange,
}: {
  designation: Designation
  onChange: (next: Designation) => void
}): React.JSX.Element {
  const router = useRouter()
  const [busy, setBusy] = useState<'take' | 'decline' | null>(null)
  const [problem, setProblem] = useState<string | null>(null)

  const run = async (
    kind: 'take' | 'decline',
    call: (id: string) => Promise<DesignationResult<Designation>>,
  ): Promise<void> => {
    setBusy(kind)
    setProblem(null)
    const result = await call(designation.id)
    setBusy(null)
    if (!result.ok) {
      setProblem(messageFor(result.problem))
      return
    }
    onChange(result.value)
    if (kind === 'take') {
      // Straight after taking ownership the official arrives at SCR-DSG-03,
      // through Confirm your identity if their account isn't anchored yet.
      const org = encodeURIComponent(designation.organisation.id)
      router.push(
        `${PROPOSAL_ROUTE}/${designation.id}?org=${org}&role=owner&identity=unconfirmed`,
      )
    }
  }

  return (
    <div className="border-bhutanndi-grid flex flex-col gap-2 rounded-xl border border-dashed px-4 py-3">
      <span className="text-bhutanndi-faint font-bhutanndi-mono text-[10px] tracking-[0.16em] uppercase">
        {copy.sampleKicker}
      </span>
      <p className="text-bhutanndi-muted m-0 text-[13px] leading-[1.5]">
        {copy.sampleOwnershipHelp}
      </p>
      <div className="flex flex-wrap gap-2.5">
        <HairlineButton
          type="button"
          disabled={busy !== null}
          onClick={() => void run('take', takeOwnershipSample)}
        >
          {copy.sampleTakeOwnership}
        </HairlineButton>
        <HairlineButton
          type="button"
          disabled={busy !== null}
          onClick={() => void run('decline', declineOwnershipSample)}
        >
          {copy.sampleDeclineOwnership}
        </HairlineButton>
      </div>
      {problem ? (
        <AuthAlert
          variant="danger"
          message={problem}
          onDismiss={() => setProblem(null)}
        />
      ) : null}
    </div>
  )
}
