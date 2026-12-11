'use client'

import {
  type Designation,
  type DesignationResult,
  type Person,
  entityTypesOf,
  entityTypesText,
  scopeText,
  shortDate,
  stageOf,
} from './designationContract'
import { MockPreview, useMockPreview, usePreviewSuffix } from './MockPreview'
import React, { useState } from 'react'
import {
  ReasonlessConfirm,
  StageBadge,
  messageFor,
  personName,
} from './DesignationParts'
import { removeNdiAccess, restoreNdiAccess } from './designationApi'

import { DetailList } from '@/components/bhutanndi/ui/DetailList'
import { EmptyState } from '@/components/bhutanndi/ui/EmptyState'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import Link from 'next/link'
import Loader from '@/components/Loader'
import { PageHeader } from '@/components/bhutanndi/ui/PageHeader'
import { Panel } from '@/components/bhutanndi/ui/Panel'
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

/** NDI's service account: named, its capability stated, its removal offered here. */
function NdiAccessRegion({
  designation,
  isOwner,
  onChange,
}: {
  designation: Designation
  isOwner: boolean
  onChange: (next: Designation) => void
}): React.JSX.Element {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const removed = designation.ndiAccess === 'REMOVED'

  const run = async (
    call: () => Promise<DesignationResult<Designation>>,
    done: string,
  ): Promise<void> => {
    setBusy(true)
    const result = await call()
    setBusy(false)
    if (!result.ok) {
      setMessage(messageFor(result.problem))
      return
    }
    setConfirming(false)
    setMessage(done)
    onChange(result.value)
  }

  return (
    <section
      className="border-bhutanndi-grid flex flex-col gap-2.5 rounded-xl border bg-[var(--bhutanndi-fill-sunk)] px-4 py-4"
      aria-label={copy.ndiHeading}
    >
      <p className="text-bhutanndi-faint font-bhutanndi-mono m-0 text-[10px] tracking-[0.16em] uppercase">
        {copy.ndiHeading}
      </p>
      <p className={body}>{removed ? copy.ndiRemoved : copy.ndiPresent}</p>
      {removed && designation.ndiAccessChangedAt ? (
        <p className="text-bhutanndi-faint m-0 text-[12.5px]">
          {shortDate(designation.ndiAccessChangedAt)}
        </p>
      ) : null}
      {message ? (
        <p role="status" className="text-bhutanndi-body m-0 text-[13.5px]">
          {message}
        </p>
      ) : null}

      {!isOwner ? (
        // Disabled with the reason, in place of the control.
        <p className={note}>{copy.notOwner(designation.ownerName)}</p>
      ) : removed ? (
        <div className="flex flex-col gap-1.5">
          <div>
            <GradientButton
              type="button"
              disabled={busy}
              onClick={() =>
                void run(() => restoreNdiAccess(designation.id), copy.restored)
              }
            >
              {copy.restoreAccess}
            </GradientButton>
          </div>
          <span className="text-bhutanndi-faint text-[12.5px]">
            {copy.restoreHint}
          </span>
        </div>
      ) : confirming ? (
        <ReasonlessConfirm
          title={copy.removeConfirmTitle}
          message={copy.removeConfirm}
          submitLabel={copy.removeSubmit}
          cancelLabel={copy.cancel}
          busy={busy}
          onCancel={() => setConfirming(false)}
          onConfirm={() =>
            void run(() => removeNdiAccess(designation.id), copy.removed)
          }
        />
      ) : (
        <div>
          <HairlineButton type="button" onClick={() => setConfirming(true)}>
            {copy.removeAccess}
          </HairlineButton>
        </div>
      )}
    </section>
  )
}

/** One entity type, and whether anything is live for it (SCR-ADO-03's rows). */
function LiveRow({
  entityType,
  live,
}: {
  entityType: string
  live: boolean
}): React.JSX.Element {
  return (
    <li className="border-bhutanndi-grid flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3.5">
      <span className="flex flex-col gap-0.5">
        <span className="text-bhutanndi-strong text-[14px] font-semibold">
          {entityType}
        </span>
        <span className="text-bhutanndi-faint text-[12.5px]">
          {live ? copy.live : copy.notAdopted}
        </span>
      </span>
      <span className="flex flex-wrap items-center gap-3">
        <StatusPill
          status={
            live
              ? copy.live.toLowerCase()
              : designationCopy.notLive.toLowerCase()
          }
        />
        <HairlineButton type="button" disabled title={copy.adoptSoon}>
          {copy.adopt}
        </HairlineButton>
      </span>
    </li>
  )
}

/** The authority's standing view of its designation (SCR-DSG-05). */
function DesignationCard({
  designation,
  isOwner,
  onChange,
}: {
  designation: Designation
  isOwner: boolean
  onChange: (next: Designation) => void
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

          {active ? (
            <NdiAccessRegion
              designation={designation}
              isOwner={isOwner}
              onChange={onChange}
            />
          ) : null}
        </div>
      </Panel>

      {active ? (
        <Panel>
          <div className="relative z-[4] flex flex-col gap-4">
            <h2 className={h2}>{copy.liveHeading}</h2>
            {designation.adoptedEntityTypes.length === 0 ? (
              <p className={body}>{copy.emptyMessage}</p>
            ) : null}
            <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
              {entityTypesOf(designation.scope).map((entityType) => (
                <LiveRow
                  key={entityType}
                  entityType={entityType}
                  live={designation.adoptedEntityTypes.includes(entityType)}
                />
              ))}
            </ul>
          </div>
        </Panel>
      ) : null}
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
 * The authority console, as far as designation goes (SCR-DSG-05). The
 * adoption region (SCR-ADO-03) joins it on the same page later.
 */
export function AuthorityConsoleView(): React.JSX.Element {
  const { organisationId, role } = useMockPreview()
  const state = useDesignationList()
  const isOwner = role === 'OWNER'

  const mine = (state.data ?? []).filter(
    (item) => item.organisation.id === organisationId,
  )
  const organisationName = mine[0]?.organisation.name ?? ''
  const waiting = mine.filter((i) => stageOf(i) === 'AWAITING_AUTHORITY')
  const standing = mine.filter((i) =>
    ['AWAITING_ACTIVATION', 'ACTIVE'].includes(stageOf(i)),
  )
  const ended = mine.filter((i) => stageOf(i) === 'WITHDRAWN')
  // A proposal that hasn't reached the authority yet isn't shown to it.
  const visible = waiting.length + standing.length + ended.length

  return (
    <div className="flex flex-col gap-6 p-6">
      <PageHeader
        crumbs={[
          ...(organisationName ? [{ label: organisationName }] : []),
          { label: designationCopy.nav.authority },
        ]}
        title={copy.title}
      />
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
        <DesignationCard
          key={item.id}
          designation={item}
          isOwner={isOwner}
          onChange={() => state.reload()}
        />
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
