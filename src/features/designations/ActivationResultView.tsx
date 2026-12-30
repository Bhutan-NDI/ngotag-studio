'use client'

import { CheckRow, HeldBackNote, detailsText } from './ActivationParts'
import {
  type Designation,
  type DesignationResult,
  allChecksPassed,
  entityTypesText,
  mayRerun,
  shortDate,
  stageOf,
} from './designationContract'
import {
  DesignationGate,
  ReasonPanel,
  StageBadge,
  messageFor,
} from './DesignationParts'
import React, { useState } from 'react'
import { useAdminDecisions, useDesignation } from './useDesignations'

import { AuthAlert } from '@/components/bhutanndi/ui/AuthAlert'
import { DESIGNATIONS_ROUTE } from './DesignationsListView'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import { Icon } from '@/components/bhutanndi/ui/icons'
import { IdentityRequired } from '@/features/platformInvitations/IdentityRequired'
import { MockPreview } from './MockPreview'
import { PageHeader } from '@/components/bhutanndi/ui/PageHeader'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import { designationCopy } from '@/config/copy/designations'
import { grantEntitlements } from './designationApi'
import { isSampleId } from './platformDesignation'
import { usePlatformAccount } from '@/features/platformInvitations/usePlatformAccount'
import { useRouter } from 'next/navigation'

const copy = designationCopy.activation

type Busy = 'run' | 'grant' | 'withdraw' | null

const failedChecks = ({ activation }: Designation): number =>
  (activation ?? []).filter((check) => check.result === 'FAIL').length

/** Something stands between it and being switched on, as last checked. */
const isStopped = (designation: Designation): boolean =>
  failedChecks(designation) > 0 || Boolean(designation.heldBack)

/** Where the last run left it, in one line. */
function statusLineOf(designation: Designation): string {
  const failed = failedChecks(designation)
  if (failed > 0) {
    return failed === 1 ? copy.oneFailed : copy.manyFailed(failed)
  }
  if (!allChecksPassed(designation.activation)) {
    return ''
  }
  // Passing every check isn't enough while a later step has failed.
  return designation.heldBack
    ? copy.checksPassedHeldBack
    : copy.success(designation.organisation.name)
}

/** The results of the last run, or what running the checks will do. */
function Results({
  designation,
  running,
  granting,
  onGrant,
}: {
  designation: Designation
  running: boolean
  granting: boolean
  onGrant?: () => void
}): React.JSX.Element {
  const { activation: checks, heldBack } = designation
  if (running) {
    return (
      <p role="status" className="text-bhutanndi-body m-0 text-[14px]">
        {copy.runningChecks}
      </p>
    )
  }
  if (!checks) {
    // The platform ran them when the organisation accepted, but keeps no
    // results to read back; a sample that has none was never checked.
    const canRun =
      stageOf(designation) === 'AWAITING_ACTIVATION' &&
      !isSampleId(designation.id)
    return (
      <div className="flex flex-col gap-1">
        <p className="text-bhutanndi-strong m-0 text-[15px] font-semibold">
          {canRun ? copy.runTitle : copy.notChecked}
        </p>
        <p className="text-bhutanndi-muted m-0 text-[14px] leading-[1.6]">
          {canRun ? copy.runMessage : copy.notCheckedMessage}
        </p>
      </div>
    )
  }
  const statusLine = statusLineOf(designation)
  return (
    <>
      {statusLine ? (
        <p
          role="status"
          className="text-bhutanndi-strong m-0 text-[14.5px] font-semibold"
        >
          {statusLine}
        </p>
      ) : null}
      <ol className="m-0 flex list-none flex-col gap-3 p-0">
        {checks.map((check) => (
          <CheckRow
            key={check.id}
            check={check}
            designation={designation}
            busy={granting}
            onGrant={onGrant}
          />
        ))}
      </ol>
      {heldBack ? (
        <HeldBackNote heldBack={heldBack} designation={designation} />
      ) : null}
      <p className="text-bhutanndi-faint m-0 text-[12.5px]">
        {copy.lastRun(
          shortDate(
            designation.checkedAt ??
              designation.activatedAt ??
              designation.acceptedAt,
          ),
        )}
      </p>
    </>
  )
}

function ChecksBody({
  designation,
  onChange,
}: {
  designation: Designation
  onChange: (next: Designation) => void
}): React.JSX.Element {
  const router = useRouter()
  const account = usePlatformAccount()
  const decisions = useAdminDecisions(designation.id)
  const [busy, setBusy] = useState<Busy>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [withdrawing, setWithdrawing] = useState(false)

  const sample = isSampleId(designation.id)
  const waiting = stageOf(designation) === 'AWAITING_ACTIVATION'
  const organisation = designation.organisation.name
  const reviewHref = `${DESIGNATIONS_ROUTE}/${designation.id}`
  // Until the account is known, it isn't asked to do what it may not be able to.
  const accountKnown = sample || account !== undefined
  const needsIdentity =
    waiting && !sample && account?.isIdentityConfirmed === false
  // A new organisation's designation ends with its invitation, not here.
  const mayWithdraw = waiting && (sample || designation.kind === 'E')

  const run = async (
    kind: Exclude<Busy, null>,
    call: () => Promise<DesignationResult<Designation>>,
  ): Promise<void> => {
    setBusy(kind)
    setNotice(null)
    setCopied(false)
    const result = await call()
    setBusy(null)
    if (!result.ok) {
      setNotice(messageFor(result.problem, 'admin'))
      return
    }
    if (
      kind === 'run' &&
      isStopped(designation) &&
      detailsText(designation) === detailsText(result.value)
    ) {
      setNotice(copy.stillFailing)
    }
    if (kind === 'grant' && isStopped(result.value)) {
      setNotice(copy.grantedOthersFailing)
    }
    if (kind === 'withdraw') {
      router.push(reviewHref)
    }
    onChange(result.value)
  }

  const grant = (): void =>
    void run('grant', () => grantEntitlements(designation.id))

  const copyDetails = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(detailsText(designation))
      setCopied(true)
    } catch {
      setNotice(copy.copyFailed)
    }
  }

  const runLabel = designation.activation ? copy.rerun : copy.run
  const copyLabel = failedChecks(designation) > 0 ? copy.copy : copy.copyForNdi

  return (
    <div className="flex flex-col gap-6 p-6">
      <PageHeader
        crumbs={[
          { label: designationCopy.list.group },
          { label: designationCopy.list.crumb, href: DESIGNATIONS_ROUTE },
          { label: copy.crumb },
        ]}
        title={copy.title}
        actions={<StageBadge designation={designation} />}
      />
      <p className="text-bhutanndi-muted m-0 max-w-[70ch] text-[14px] leading-[1.6]">
        {copy.intro(organisation, entityTypesText(designation.scope))}
      </p>
      {sample ? <MockPreview /> : null}

      {notice ? (
        <AuthAlert
          variant="danger"
          message={notice}
          onDismiss={() => setNotice(null)}
        />
      ) : null}

      <Panel>
        <div className="relative z-[4] flex flex-col gap-5">
          <Results
            designation={designation}
            running={busy === 'run'}
            granting={busy === 'grant'}
            onGrant={sample ? grant : undefined}
          />

          {needsIdentity ? <IdentityRequired action="activate" /> : null}

          {withdrawing ? (
            <ReasonPanel
              title={designationCopy.common.reasonLabel}
              help={copy.withdrawHelp}
              submitLabel={copy.withdrawSubmit}
              cancelLabel={copy.cancel}
              busy={busy === 'withdraw'}
              onCancel={() => setWithdrawing(false)}
              onSubmit={(reason) =>
                void run('withdraw', () =>
                  decisions.withdraw(designation.id, reason),
                )
              }
            />
          ) : (
            <div className="border-bhutanndi-subtle flex flex-wrap items-center gap-2.5 border-t pt-4">
              {designation.status === 'ACTIVE' ? (
                <GradientButton
                  type="button"
                  onClick={() => router.push(DESIGNATIONS_ROUTE)}
                >
                  {copy.continue}
                </GradientButton>
              ) : null}
              {waiting &&
              accountKnown &&
              !needsIdentity &&
              mayRerun(designation.heldBack) ? (
                <GradientButton
                  type="button"
                  disabled={busy !== null}
                  onClick={() =>
                    void run('run', () => decisions.activate(designation))
                  }
                >
                  <Icon name="refresh" size={15} strokeWidth={2.2} />
                  {busy === 'run' ? copy.running : runLabel}
                </GradientButton>
              ) : null}
              {isStopped(designation) ? (
                <HairlineButton
                  type="button"
                  onClick={() => void copyDetails()}
                >
                  {copied ? copy.copied : copyLabel}
                </HairlineButton>
              ) : null}
              <HairlineButton
                type="button"
                onClick={() => router.push(reviewHref)}
              >
                {copy.view}
              </HairlineButton>
              {mayWithdraw ? (
                <HairlineButton
                  type="button"
                  disabled={busy !== null}
                  onClick={() => setWithdrawing(true)}
                >
                  {copy.withdraw}
                </HairlineButton>
              ) : null}
            </div>
          )}
        </div>
      </Panel>
    </div>
  )
}

/** SCR-DSG-04 — Activation result. */
export function ActivationResultView({
  id,
}: {
  id: string
}): React.JSX.Element {
  const state = useDesignation(id)
  return (
    <DesignationGate state={state} backHref={DESIGNATIONS_ROUTE}>
      {(designation) => (
        <ChecksBody designation={designation} onChange={state.set} />
      )}
    </DesignationGate>
  )
}
