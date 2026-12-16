'use client'

import {
  type Designation,
  type Person,
  entityTypesText,
  scopeText,
  shortDate,
  stageOf,
} from './designationContract'
import { MockPreview, useMockPreview, usePreviewSuffix } from './MockPreview'
import { StageBadge, personName } from './DesignationParts'

import { DetailList } from '@/components/bhutanndi/ui/DetailList'
import { EmptyState } from '@/components/bhutanndi/ui/EmptyState'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import Link from 'next/link'
import Loader from '@/components/Loader'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import React from 'react'
import { StatusPill } from '@/components/bhutanndi/ui/StatusPill'
import { designationCopy } from '@/config/copy/designations'
import { useDesignationList } from './useDesignations'

const copy = designationCopy.status

export const AUTHORITY_ROUTE = '/authority'
export const PROPOSAL_ROUTE = '/authority/proposals'

const body = 'text-bhutanndi-body m-0 text-[14px] leading-[1.65]'
const h2 = 'font-display text-bhutanndi-strong m-0 text-[16px] font-semibold'
const note =
  'border-bhutanndi-grid text-bhutanndi-body m-0 rounded-xl border px-4 py-3 text-[13.5px] leading-[1.55]'

/** The authority's standing view of its designation (SCR-DSG-05). */
function DesignationCard({
  designation,
}: {
  designation: Designation
}): React.JSX.Element {
  const organisation = designation.organisation.name
  const stage = stageOf(designation)
  const finishing = stage === 'AWAITING_ACTIVATION'
  const active = stage === 'ACTIVE'
  const people = [designation.proposedBy, designation.approvedBy]
    .filter((person): person is Person => person !== null)
    .map((person) => personName(person, 'authority'))
    .join(' and ')

  return (
    <>
      <Panel>
        <div className="relative z-[4] flex flex-col gap-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 className={h2}>{copy.designation}</h2>
            {finishing ? (
              <StatusPill status="finishing set-up" />
            ) : (
              <StageBadge designation={designation} />
            )}
          </div>
          <p className={body}>
            {copy.summary(organisation, entityTypesText(designation.scope))}
          </p>
          {finishing ? <p className={note}>{copy.finishing}</p> : null}

          {designation.stop ? (
            <div className="border-bhutanndi-grid flex flex-col gap-1.5 rounded-xl border px-4 py-3.5">
              <p className="text-bhutanndi-strong m-0 text-[14px] font-semibold">
                {copy.stoppedHeading}
              </p>
              <p className={body}>
                {designation.stop === 'IDENTITY_CHANGED'
                  ? copy.stoppedIdentity(organisation)
                  : copy.stoppedUnavailable(organisation)}
              </p>
              {/* Must survive review unchanged (UX-EW-02 §3.2). */}
              <p className={body}>{copy.stoppedStatement}</p>
              <p className="text-bhutanndi-muted m-0 text-[13.5px]">
                {copy.stoppedAction}
              </p>
            </div>
          ) : null}

          <DetailList
            items={[
              { label: copy.confirms, value: scopeText(designation.scope) },
              { label: copy.proposedAndApproved, value: people },
              {
                label: copy.accepted,
                value: `${designation.acceptedBy?.name ?? ''}, ${shortDate(
                  designation.acceptedAt,
                )}`,
              },
              ...(active
                ? [
                    {
                      label: copy.switchedOn,
                      value: shortDate(designation.activatedAt),
                    },
                  ]
                : []),
            ]}
          />
        </div>
      </Panel>
    </>
  )
}

function PendingCard({
  designation,
}: {
  designation: Designation
}): React.JSX.Element {
  const suffix = usePreviewSuffix()
  return (
    <Panel>
      <div className="relative z-[4] flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <StatusPill status={designationCopy.waitingForYou.toLowerCase()} />
          <p className={body}>
            {copy.pendingMessage(
              designation.organisation.name,
              entityTypesText(designation.scope),
            )}
          </p>
        </div>
        <Link href={`${PROPOSAL_ROUTE}/${designation.id}${suffix}`}>
          <GradientButton type="button">{copy.pendingOpen}</GradientButton>
        </Link>
      </div>
    </Panel>
  )
}

/**
 * The designation region of the authority console (SCR-DSG-05). It sits on
 * /authority under the adoption region (SCR-ADO-03), which owns the page, and
 * shows only while the designations flag is on.
 */
export function DesignationAuthoritySection(): React.JSX.Element {
  const { organisationId } = useMockPreview()
  const state = useDesignationList()

  const mine = (state.data ?? []).filter(
    (item) => item.organisation.id === organisationId,
  )
  const waiting = mine.filter((i) => stageOf(i) === 'AWAITING_AUTHORITY')
  const standing = mine.filter((i) =>
    ['AWAITING_ACTIVATION', 'ACTIVE'].includes(stageOf(i)),
  )
  const ended = mine.filter((i) => stageOf(i) === 'WITHDRAWN')
  // A proposal that hasn't reached the authority yet isn't shown to it.
  const visible = waiting.length + standing.length + ended.length

  return (
    <div className="flex flex-col gap-6">
      <MockPreview showSelectors />

      {state.loading && !state.data ? (
        <div className="flex justify-center p-10">
          <Loader />
        </div>
      ) : null}

      {state.data && visible === 0 ? (
        <Panel>
          <EmptyState
            icon="certificate"
            title={copy.none}
            message={copy.noneMessage}
          />
        </Panel>
      ) : null}

      {waiting.map((item) => (
        <PendingCard key={item.id} designation={item} />
      ))}

      {standing.map((item) => (
        <DesignationCard key={item.id} designation={item} />
      ))}

      {ended.map((item) => (
        <Panel key={item.id}>
          <div className="relative z-[4] flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className={h2}>{copy.withdrawnHeading}</h2>
              <StageBadge designation={item} />
            </div>
            <p className={body}>
              {copy.summary(
                item.organisation.name,
                entityTypesText(item.scope),
              )}
            </p>
            <p className={body}>
              {copy.withdrawnMessage(item.withdrawReason ?? '')}
            </p>
            <p className="text-bhutanndi-muted m-0 text-[13.5px]">
              {copy.withdrawnNothing}
            </p>
          </div>
        </Panel>
      ))}
    </div>
  )
}
