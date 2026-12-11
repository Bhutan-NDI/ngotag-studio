'use client'

import {
  AUTHORITY_ROUTE,
  STOP_ROUTE,
  formatAdoptionDate,
  reviewRoute,
  useAuthorityAccess,
  useAuthorityConsole,
} from './useAuthority'
import {
  type EntityTypeState,
  earlierVersionsOf,
  stageOf,
} from './adoptionContract'
import { NOTHING_UNVERIFIED, adoptionCopy } from '@/config/copy/adoption'
import React, { useState } from 'react'

import { AuthAlert } from '@/components/bhutanndi/ui/AuthAlert'
import { DataTable } from '@/components/bhutanndi/ui/DataTable'
import { EmptyState } from '@/components/bhutanndi/ui/EmptyState'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import { Icon } from '@/components/bhutanndi/ui/icons'
import Link from 'next/link'
import Loader from '@/components/Loader'
import { PageHeader } from '@/components/bhutanndi/ui/PageHeader'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import { StatusPill } from '@/components/bhutanndi/ui/StatusPill'
import { useRouter } from 'next/navigation'

const copy = adoptionCopy.console

/** What the row says now: live, stopped, or waiting on a draft. */
function RowStatus({ type }: { type: EntityTypeState }): React.JSX.Element {
  const stage = stageOf(type)
  if (stage.kind === 'live') {
    return <StatusPill status="active" />
  }
  return (
    <StatusPill status={stage.kind === 'stopped' ? 'stopped' : 'not live'} />
  )
}

/** The row's one-line summary, UC-18. */
function summaryLine(type: EntityTypeState): string {
  const stage = stageOf(type)
  if (stage.kind === 'live') {
    return copy.liveRow(
      type.entityTypeLabel,
      formatAdoptionDate(stage.current.adoptedAt),
      stage.current.version,
      stage.current.adoptedByName,
    )
  }
  if (stage.kind === 'stopped') {
    return copy.stoppedRow(
      formatAdoptionDate(stage.last.withdrawnAt),
      stage.last.withdrawnByName ?? copy.ownerFallback,
    )
  }
  return copy.notAdopted
}

function RowSummary({ type }: { type: EntityTypeState }): React.JSX.Element {
  const stage = stageOf(type)
  const [open, setOpen] = useState(false)
  // The one in use now is the row's own line; only the ones before it are listed.
  const earlier = earlierVersionsOf(type)

  const line = summaryLine(type)

  let next: string | null = null
  if (type.objection) {
    next = copy.objectionOpen
  } else if (stage.kind !== 'live') {
    next = type.draftReady ? copy.draftWaiting : copy.draftNotReady
  }

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="text-bhutanndi-body text-[13.5px] leading-[1.55]">
        {line}
      </span>
      {next ? (
        <span className="text-bhutanndi-muted text-[13px] leading-[1.5]">
          {next}
        </span>
      ) : null}
      {stage.kind === 'live' && earlier.length > 0 ? (
        <span className="text-bhutanndi-muted text-[13px] leading-[1.5]">
          {copy.earlierVersions(earlier[0].version)}
        </span>
      ) : null}
      {earlier.length > 0 ? (
        <>
          <button
            type="button"
            className="ndi-plainlink text-bhutanndi-accent self-start text-[13px]"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            {copy.viewEarlier}
          </button>
          {open ? (
            <ul className="text-bhutanndi-muted m-0 flex list-none flex-col gap-1 p-0 text-[12.5px] leading-[1.5]">
              {earlier.map((v) => (
                <li key={v.version}>
                  {copy.versionLine(
                    v.version,
                    formatAdoptionDate(v.adoptedAt),
                    v.adoptedByName,
                    v.withdrawnAt ? formatAdoptionDate(v.withdrawnAt) : null,
                  )}
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : null}
    </div>
  )
}

/**
 * SCR-ADO-03 — "Live in your name". Every entity type in the designation,
 * what is adopted and since when, and NDI's access. Stopping starts from
 * "Stop something" (SCR-ADO-04); turning NDI's access back on (A4) belongs
 * to the SCR-DSG-05 region of this page and isn't built here.
 */
export function AuthorityConsoleView(): React.JSX.Element {
  const { state, reload } = useAuthorityConsole()
  const { role } = useAuthorityAccess()
  const router = useRouter()
  const owner = role === 'owner'

  const consoleData =
    state.kind === 'ready'
      ? state.console
      : state.kind === 'error'
        ? state.console
        : null
  const stale = state.kind === 'error'
  const anyLive = consoleData?.entityTypes.some(
    (t) => stageOf(t).kind === 'live',
  )

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        crumbs={[{ label: copy.title, href: AUTHORITY_ROUTE }]}
        title={copy.title}
        actions={
          owner && consoleData ? (
            <HairlineButton onClick={() => router.push(STOP_ROUTE)}>
              {adoptionCopy.console.stopSomething}
            </HairlineButton>
          ) : null
        }
      />

      <p className="text-bhutanndi-muted m-0 max-w-[68ch] text-[14px] leading-[1.6]">
        {copy.lead}
      </p>

      {stale ? (
        <AuthAlert variant="danger" message={copy.stale} onDismiss={reload} />
      ) : null}

      {role === 'member' ? (
        <p className="text-bhutanndi-muted m-0 flex items-start gap-2 text-[13.5px] leading-[1.6]">
          <Icon
            name="info"
            size={15}
            strokeWidth={2}
            className="mt-0.5 flex-none"
          />
          {copy.readOnly(copy.ownerFallback)}
        </p>
      ) : null}

      {state.kind === 'loading' ? <Loader /> : null}

      {state.kind === 'unavailable' ? (
        <Panel>
          <EmptyState
            icon="building"
            title={copy.unavailableTitle}
            message={copy.unavailableMessage}
          />
        </Panel>
      ) : null}

      {consoleData ? (
        <>
          <Panel padded={false}>
            <DataTable
              columns={copy.columns}
              empty={{
                icon: 'shieldCheck',
                title: copy.emptyTitle,
                message: copy.emptyMessage,
              }}
            >
              {consoleData.entityTypes.length > 0
                ? consoleData.entityTypes.map((type) => {
                    const stage = stageOf(type)
                    const canReview =
                      owner &&
                      stage.kind !== 'live' &&
                      type.draftReady &&
                      !type.objection
                    return (
                      <tr key={type.entityType}>
                        <td className="font-medium capitalize">
                          {type.entityTypeLabel}
                        </td>
                        <td>
                          <RowStatus type={type} />
                        </td>
                        <td>
                          <RowSummary type={type} />
                        </td>
                        <td>
                          {canReview || (owner && type.objection) ? (
                            <Link
                              href={reviewRoute(type.entityType)}
                              className="ndi-plainlink text-bhutanndi-accent inline-flex items-center gap-1.5 text-[13px] font-medium whitespace-nowrap"
                            >
                              {stage.kind === 'stopped'
                                ? copy.readAgain
                                : copy.review}
                              <Icon
                                name="arrowRight"
                                size={14}
                                strokeWidth={2}
                              />
                            </Link>
                          ) : null}
                        </td>
                      </tr>
                    )
                  })
                : null}
            </DataTable>
            {consoleData.entityTypes.length > 0 && !anyLive ? (
              <p className="text-bhutanndi-muted m-0 px-5 pb-5 text-[13.5px] leading-[1.6] min-[641px]:px-6">
                {copy.emptyTitle} {copy.emptyMessage}
              </p>
            ) : null}
          </Panel>

          <Panel>
            <div className="flex items-start gap-3">
              <Icon
                name={consoleData.ndiAccess === 'PRESENT' ? 'wallet' : 'info'}
                size={18}
                strokeWidth={1.8}
                className="text-bhutanndi-accent mt-0.5 flex-none"
              />
              <div className="flex flex-col gap-2">
                <StatusPill
                  status={
                    consoleData.ndiAccess === 'PRESENT' ? 'active' : 'paused'
                  }
                />
                <p className="text-bhutanndi-body m-0 text-[14px] leading-[1.6]">
                  {consoleData.ndiAccess === 'PRESENT'
                    ? copy.ndiPresent
                    : copy.ndiRemoved}
                </p>
              </div>
            </div>
          </Panel>

          <p className="text-bhutanndi-muted m-0 text-[13.5px] leading-[1.6]">
            {NOTHING_UNVERIFIED}
          </p>
        </>
      ) : null}
    </div>
  )
}
