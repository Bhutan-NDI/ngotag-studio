'use client'

import { CouldNotRead, StageBadge } from './DesignationParts'
import {
  type Designation,
  entityTypesText,
  shortDate,
  stageOf,
} from './designationContract'
import React, { useMemo } from 'react'

import { EmptyState } from '@/components/bhutanndi/ui/EmptyState'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { Icon } from '@/components/bhutanndi/ui/icons'
import Link from 'next/link'
import Loader from '@/components/Loader'
import { PageHeader } from '@/components/bhutanndi/ui/PageHeader'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import { designationCopy } from '@/config/copy/designations'
import { useDesignationList } from './useDesignations'
import { useRouter } from 'next/navigation'

const copy = designationCopy.list

export const DESIGNATIONS_ROUTE = '/platform/designations'
export const PROPOSE_ROUTE = '/platform/designations/new'

/** The line under an organisation's name: who last acted, and when. */
function subline(designation: Designation): string {
  switch (stageOf(designation)) {
    case 'AWAITING_APPROVAL':
      return copy.proposedLine(
        designation.proposedBy.name,
        shortDate(designation.proposedAt),
      )
    case 'AWAITING_OWNERSHIP':
    case 'AWAITING_AUTHORITY':
      return copy.approvedLine(
        designation.approvedBy?.name ?? '',
        shortDate(designation.approvedAt),
      )
    case 'AWAITING_ACTIVATION':
      return copy.acceptedLine(
        designation.acceptedBy?.name ?? '',
        shortDate(designation.acceptedAt),
      )
    case 'ACTIVE':
      return copy.sinceLine(shortDate(designation.activatedAt))
    default:
      // E20 is shown to NDI wherever the ended designation appears.
      return designation.delistedAt
        ? `${copy.endedLine(shortDate(designation.withdrawnAt))} · ${copy.delisted}`
        : copy.endedLine(shortDate(designation.withdrawnAt))
  }
}

function Item({
  designation,
}: {
  designation: Designation
}): React.JSX.Element {
  return (
    <li>
      <Link
        href={`${DESIGNATIONS_ROUTE}/${designation.id}`}
        className="ndi-plainlink flex flex-wrap items-center justify-between gap-3 px-5 py-4 no-underline hover:bg-[var(--bhutanndi-fill-sunk)]"
      >
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="text-bhutanndi-strong text-[14.5px] font-semibold">
            {designation.organisation.name} ·{' '}
            {entityTypesText(designation.scope)}
          </span>
          <span className="text-bhutanndi-faint text-[12.5px]">
            {subline(designation)}
          </span>
        </span>
        <StageBadge designation={designation} />
      </Link>
    </li>
  )
}

function Section({
  title,
  items,
  empty,
}: {
  title: string
  items: Designation[]
  empty: React.ReactNode
}): React.JSX.Element {
  return (
    <section className="flex flex-col gap-3" aria-label={title}>
      <h2 className="font-display text-bhutanndi-strong m-0 text-[16px] font-semibold">
        {title}
      </h2>
      {items.length === 0 ? (
        empty
      ) : (
        <Panel padded={false}>
          <ul className="divide-bhutanndi-grid m-0 flex list-none flex-col divide-y p-0">
            {items.map((item) => (
              <Item key={item.id} designation={item} />
            ))}
          </ul>
        </Panel>
      )}
    </section>
  )
}

const oneLine = (text: string): React.JSX.Element => (
  <p className="text-bhutanndi-muted border-bhutanndi-grid m-0 rounded-xl border px-5 py-3.5 text-[13.5px]">
    {text}
  </p>
)

/**
 * The administrator's list of designations: what waits for a second
 * administrator, what waits for the organisation, what is held up by the
 * activation checks, and what is designated. Every pending item is reachable
 * here, never only from an emailed link.
 */
export function DesignationsListView(): React.JSX.Element {
  const router = useRouter()
  const state = useDesignationList()

  const groups = useMemo(() => {
    const all = state.data ?? []
    const at = (stage: ReturnType<typeof stageOf>): Designation[] =>
      all.filter((item) => stageOf(item) === stage)
    return {
      awaitingApproval: at('AWAITING_APPROVAL'),
      // Waiting on the organisation's side: its official, then its owner.
      withAuthority: [...at('AWAITING_OWNERSHIP'), ...at('AWAITING_AUTHORITY')],
      checking: at('AWAITING_ACTIVATION'),
      designated: at('ACTIVE'),
      ended: at('WITHDRAWN'),
    }
  }, [state.data])

  return (
    <div className="flex flex-col gap-6 p-6">
      <PageHeader
        crumbs={[{ label: copy.group }, { label: copy.crumb }]}
        title={copy.title}
        actions={
          <GradientButton
            type="button"
            onClick={() => router.push(PROPOSE_ROUTE)}
          >
            <Icon name="plus" size={16} strokeWidth={2} />
            {copy.propose}
          </GradientButton>
        }
      />
      <p className="text-bhutanndi-muted m-0 max-w-[70ch] text-[14px] leading-[1.6]">
        {copy.intro}
      </p>
      {state.loading && !state.data ? (
        <div className="flex justify-center p-10">
          <Loader />
        </div>
      ) : null}

      {!state.loading && !state.data ? <CouldNotRead state={state} /> : null}

      {state.data ? (
        <>
          <Section
            title={copy.awaitingApproval}
            items={groups.awaitingApproval}
            empty={
              <Panel>
                <EmptyState
                  icon="userCheck"
                  title={copy.nothingToApprove}
                  message={copy.nothingToApproveMessage}
                />
              </Panel>
            }
          />
          <Section
            title={copy.withAuthority}
            items={groups.withAuthority}
            empty={oneLine(copy.nothingWithAuthority)}
          />
          <Section
            title={copy.checksNotPassing}
            items={groups.checking}
            empty={oneLine(copy.nothingChecking)}
          />
          <Section
            title={copy.designated}
            items={groups.designated}
            empty={oneLine(copy.nothingDesignated)}
          />
          {groups.ended.length > 0 ? (
            <Section title={copy.ended} items={groups.ended} empty={null} />
          ) : null}
        </>
      ) : null}
    </div>
  )
}
