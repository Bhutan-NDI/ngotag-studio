'use client'

import {
  type ActivationCheck,
  type Designation,
  type DesignationResult,
  allChecksPassed,
  entityTypesText,
  registryAllowsRerun,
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
import {
  grantEntitlements,
  rerunActivation,
  withdrawDesignation,
} from './designationApi'

import { AuthAlert } from '@/components/bhutanndi/ui/AuthAlert'
import { DESIGNATIONS_ROUTE } from './DesignationsListView'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import { Icon } from '@/components/bhutanndi/ui/icons'
import { MockPreview } from './MockPreview'
import { PageHeader } from '@/components/bhutanndi/ui/PageHeader'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import { designationCopy } from '@/config/copy/designations'
import { useDesignation } from './useDesignations'
import { useRouter } from 'next/navigation'

const copy = designationCopy.activation

const officialOf = (designation: Designation): string =>
  designation.official?.name ?? designation.ownerName

/** The platform's own words, because an engineer acts on them (UXD-19). */
function failureText(check: ActivationCheck, designation: Designation): string {
  const organisation = designation.organisation.name
  switch (check.failure) {
    case 'E1':
      return copy.e1(organisation)
    case 'E2':
      return copy.e2(organisation)
    case 'E3':
      return check.unseeded
        ? copy.e3Unseeded(check.observed ?? '')
        : copy.e3(organisation, check.observed ?? '')
    case 'E4':
      return copy.e4(organisation, (check.missing ?? []).join(', '))
    case 'E5':
      return copy.e5(check.incumbent ?? '', check.incumbentEntityType ?? '')
    case 'E16':
      return copy.e16(
        organisation,
        (check.accounts ?? [])
          .map((account) => `${account.name} (${account.role})`)
          .join(', '),
        officialOf(designation),
      )
    default:
      return ''
  }
}

/** The Trust Registry's outcome in the specification's words (§3.5). */
function registryText(designation: Designation): string {
  const { registry } = designation
  const authority = designation.organisation.name
  switch (registry?.problem) {
    case 'E17':
      return copy.e17(authority)
    case 'E18':
      return copy.e18
    case 'E19':
      return copy.e19(authority, registry.reason ?? '')
    case 'E21':
      return copy.e21(authority)
    default:
      return ''
  }
}

/** NDI grants entitlements and withdraws a clashing designation; the organisation does the rest. */
const resolvedByNdi = (check: ActivationCheck): boolean =>
  check.failure === 'E4' || check.failure === 'E5'

const resultLabel = (check: ActivationCheck): string => {
  if (check.result === 'PASS') {
    return copy.pass
  }
  return check.result === 'FAIL' ? copy.fail : copy.notRun
}

const errorStyle = { color: 'var(--bhutanndi-text-danger)' }

function CheckRow({
  check,
  designation,
  busy,
  onGrant,
}: {
  check: ActivationCheck
  designation: Designation
  busy: boolean
  onGrant: () => void
}): React.JSX.Element {
  const failed = check.result === 'FAIL'
  return (
    <li
      className="border-bhutanndi-grid flex flex-col gap-2 rounded-xl border px-4 py-3.5"
      style={failed ? { borderColor: 'var(--bhutanndi-text-danger)' } : {}}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-bhutanndi-strong flex items-center gap-2.5 text-[14px] font-medium">
          {/* An icon and a word, never colour alone (SC 1.4.1). */}
          <span style={failed ? errorStyle : {}}>
            <Icon name={failed ? 'close' : 'check'} size={16} strokeWidth={2} />
          </span>
          {copy.checks[check.id]}
        </span>
        <span
          className="border-bhutanndi-grid rounded-full border px-2.5 py-0.5 text-[12px] font-semibold"
          style={failed ? errorStyle : {}}
        >
          {resultLabel(check)}
        </span>
      </div>
      {failed ? (
        <div className="flex flex-col gap-2 pl-[26px]">
          <p className="text-bhutanndi-faint m-0 text-[12.5px]">
            {check.failure === 'E4' && check.missing
              ? `${copy.observed}: ${check.missing.join(', ')} · `
              : check.observed
                ? `${copy.observed}: ${check.observed} · `
                : ''}
            {check.failure === 'E16'
              ? copy.resolvedByOfficial(officialOf(designation))
              : resolvedByNdi(check)
                ? copy.resolvedByNdi
                : copy.resolvedByAuthority}
          </p>
          <p className="text-bhutanndi-body m-0 text-[13.5px] leading-[1.6]">
            {failureText(check, designation)}
          </p>
          {check.failure === 'E4' ? (
            <div>
              <HairlineButton type="button" disabled={busy} onClick={onGrant}>
                {busy ? copy.granting : copy.grant}
              </HairlineButton>
            </div>
          ) : null}
        </div>
      ) : null}
    </li>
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
  const [busy, setBusy] = useState<'rerun' | 'grant' | 'withdraw' | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [withdrawing, setWithdrawing] = useState(false)

  const checks = designation.activation
  const stage = stageOf(designation)
  const organisation = designation.organisation.name
  const checksPassed = allChecksPassed(checks)
  // Passing every check isn't enough while the listing has failed.
  const passed = checksPassed && designation.registry === null
  const failing = (checks ?? []).filter((check) => check.result === 'FAIL')
  const reviewHref = `${DESIGNATIONS_ROUTE}/${designation.id}`

  const run = async (
    kind: 'rerun' | 'grant' | 'withdraw',
    call: () => Promise<DesignationResult<Designation>>,
  ): Promise<void> => {
    setBusy(kind)
    setNotice(null)
    const result = await call()
    setBusy(null)
    if (!result.ok) {
      setNotice(messageFor(result.problem))
      return
    }
    if (kind === 'rerun' && !allChecksPassed(result.value.activation)) {
      setNotice(copy.stillFailing)
    }
    if (kind === 'grant' && !allChecksPassed(result.value.activation)) {
      setNotice(copy.grantedOthersFailing)
    }
    if (kind === 'withdraw') {
      router.push(reviewHref)
    }
    onChange(result.value)
  }

  const copyDetails = async (): Promise<void> => {
    const lines = [
      ...failing.map(
        (check) =>
          `${copy.checks[check.id]}: ${failureText(check, designation)}`,
      ),
      ...(designation.registry
        ? [`${copy.registryKicker}: ${registryText(designation)}`]
        : []),
    ]
    try {
      await navigator.clipboard.writeText([organisation, ...lines].join('\n'))
      setCopied(true)
    } catch {
      setNotice(designationCopy.common.unreachable)
    }
  }

  let statusLine = ''
  if (passed) {
    statusLine = copy.success(organisation)
  } else if (checksPassed) {
    statusLine = copy.checksPassedNotListed
  } else if (failing.length === 1) {
    statusLine = copy.oneFailed
  } else if (failing.length > 1) {
    statusLine = copy.manyFailed(failing.length)
  }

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
      <MockPreview />

      {notice ? (
        <AuthAlert
          variant="danger"
          message={notice}
          onDismiss={() => setNotice(null)}
        />
      ) : null}

      <Panel>
        <div className="relative z-[4] flex flex-col gap-5">
          {!checks ? (
            <div className="flex flex-col gap-1">
              <p className="text-bhutanndi-strong m-0 text-[15px] font-semibold">
                {copy.notChecked}
              </p>
              <p className="text-bhutanndi-muted m-0 text-[14px]">
                {copy.notCheckedMessage}
              </p>
            </div>
          ) : (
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
                    busy={busy === 'grant'}
                    onGrant={() =>
                      void run('grant', () => grantEntitlements(designation.id))
                    }
                  />
                ))}
              </ol>
              {designation.registry ? (
                <div
                  role="status"
                  className="flex flex-col gap-2 rounded-xl border px-4 py-3.5"
                  style={{ borderColor: 'var(--bhutanndi-text-danger)' }}
                >
                  <p className="text-bhutanndi-faint font-bhutanndi-mono m-0 text-[10px] tracking-[0.16em] uppercase">
                    {copy.registryKicker}
                  </p>
                  <p className="text-bhutanndi-faint m-0 text-[12.5px]">
                    {copy.resolvedByNdi}
                  </p>
                  <p className="text-bhutanndi-body m-0 text-[13.5px] leading-[1.6]">
                    {registryText(designation)}
                  </p>
                </div>
              ) : null}
              <p className="text-bhutanndi-faint m-0 text-[12.5px]">
                {copy.lastRun(
                  shortDate(designation.activatedAt ?? designation.acceptedAt),
                )}
              </p>
            </>
          )}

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
                  withdrawDesignation(designation.id, reason),
                )
              }
            />
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              {passed ? (
                <GradientButton
                  type="button"
                  onClick={() => router.push(DESIGNATIONS_ROUTE)}
                >
                  {copy.continue}
                </GradientButton>
              ) : null}
              {stage === 'AWAITING_ACTIVATION' &&
              registryAllowsRerun(designation.registry) ? (
                <GradientButton
                  type="button"
                  disabled={busy !== null}
                  onClick={() =>
                    void run('rerun', () => rerunActivation(designation.id))
                  }
                >
                  {busy === 'rerun' ? copy.rerunning : copy.rerun}
                </GradientButton>
              ) : null}
              {failing.length > 0 || designation.registry ? (
                <HairlineButton
                  type="button"
                  onClick={() => void copyDetails()}
                >
                  {copied ? copy.copied : copy.copy}
                </HairlineButton>
              ) : null}
              <HairlineButton
                type="button"
                onClick={() => router.push(reviewHref)}
              >
                {copy.view}
              </HairlineButton>
              {stage === 'AWAITING_ACTIVATION' ? (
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
