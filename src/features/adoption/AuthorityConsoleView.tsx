'use client'

import {
  AUTHORITY_ROUTE,
  PAUSE_NDI_ROUTE,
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
import { EmptyState } from '@/components/bhutanndi/ui/EmptyState'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import { Icon } from '@/components/bhutanndi/ui/icons'
import { LABEL_CLASS } from '@/components/bhutanndi/ui/formStyles'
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
    return <StatusPill status="live" />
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

/** One entity type: its name, what is live, and what the owner can do next. */
function EntityTypeRow({
  type,
  owner,
}: {
  type: EntityTypeState
  owner: boolean
}): React.JSX.Element {
  const router = useRouter()
  const stage = stageOf(type)
  const canReview =
    owner && stage.kind !== 'live' && type.draftReady && !type.objection
  const showAction = canReview || (owner && Boolean(type.objection))

  return (
    <li className="border-bhutanndi-grid flex flex-col gap-3 border-t px-5 py-4 first:border-t-0 min-[641px]:flex-row min-[641px]:items-center min-[641px]:px-6">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-bhutanndi-strong text-[14.5px] font-medium capitalize">
          {type.entityTypeLabel}
        </span>
        <RowSummary type={type} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <RowStatus type={type} />
        {showAction ? (
          <HairlineButton
            onClick={() => router.push(reviewRoute(type.entityType))}
          >
            {stage.kind === 'stopped' ? copy.readAgain : copy.review}
          </HairlineButton>
        ) : null}
      </div>
    </li>
  )
}

function SectionHeading({ children }: { children: string }): React.JSX.Element {
  return (
    <h2 className="font-display text-bhutanndi-strong m-0 text-[17px] font-semibold tracking-[-0.01em]">
      {children}
    </h2>
  )
}

/**
 * SCR-ADO-03 — "Live in your name", laid out as the prototype's "Your
 * authority" page: every entity type in the designation, what is adopted and
 * since when, and NDI's access. Stopping starts from "Stop something"
 * (SCR-ADO-04); turning NDI's access back on (A4) and the designation itself
 * belong to the SCR-DSG-05 region of this page and aren't built here.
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
        crumbs={[{ label: copy.crumb, href: AUTHORITY_ROUTE }]}
        title={copy.pageTitle}
        actions={
          owner && consoleData ? (
            <HairlineButton onClick={() => router.push(STOP_ROUTE)}>
              {copy.stopSomething}
            </HairlineButton>
          ) : null
        }
      />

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
          <section className="flex flex-col gap-3">
            <SectionHeading>{copy.title}</SectionHeading>
            <p className="text-bhutanndi-muted m-0 max-w-[68ch] text-[14px] leading-[1.6]">
              {copy.lead}
            </p>
            <Panel padded={false}>
              {consoleData.entityTypes.length > 0 ? (
                <ul className="m-0 list-none p-0">
                  {consoleData.entityTypes.map((type) => (
                    <EntityTypeRow
                      key={type.entityType}
                      type={type}
                      owner={owner}
                    />
                  ))}
                </ul>
              ) : (
                <EmptyState
                  icon="shieldCheck"
                  title={copy.emptyTitle}
                  message={copy.emptyMessage}
                />
              )}
              {consoleData.entityTypes.length > 0 && !anyLive ? (
                <p className="text-bhutanndi-muted border-bhutanndi-grid m-0 border-t px-5 py-4 text-[13.5px] leading-[1.6] min-[641px]:px-6">
                  {copy.emptyTitle} {copy.emptyMessage}
                </p>
              ) : null}
            </Panel>
            <p className="text-bhutanndi-muted m-0 text-[13.5px] leading-[1.6]">
              {NOTHING_UNVERIFIED}
            </p>
          </section>

          <section className="border-bhutanndi-grid bg-bhutanndi-raised flex flex-col gap-3 rounded-[12px] border p-4 min-[641px]:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className={LABEL_CLASS}>{copy.ndiHeading}</span>
              <StatusPill
                status={
                  consoleData.ndiAccess === 'PRESENT' ? 'active' : 'paused'
                }
              />
            </div>
            <p className="text-bhutanndi-body m-0 text-[14px] leading-[1.6]">
              {consoleData.ndiAccess === 'PRESENT'
                ? copy.ndiPresent
                : copy.ndiRemoved}
            </p>
            {owner && consoleData.ndiAccess === 'PRESENT' ? (
              <HairlineButton
                className="self-start"
                onClick={() => router.push(PAUSE_NDI_ROUTE)}
              >
                {copy.removeNdi}
              </HairlineButton>
            ) : null}
          </section>
        </>
      ) : null}
    </div>
  )
}
