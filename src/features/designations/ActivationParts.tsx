'use client'

/** SCR-DSG-04's rows: each check, and what stopped it after the checks. */

import {
  type ActivationCheck,
  type Designation,
  type HeldBack,
  type Resolver,
  isListingProblem,
} from './designationContract'

import { DESIGNATIONS_ROUTE } from './DesignationsListView'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import { Icon } from '@/components/bhutanndi/ui/icons'
import Link from 'next/link'
import React from 'react'
import { designationCopy } from '@/config/copy/designations'

const copy = designationCopy.activation

const officialOf = (designation: Designation): string =>
  designation.official?.name ?? designation.ownerName

/** The method and the network are named, because an engineer acts on them (UXD-19). */
export function failureText(
  check: ActivationCheck,
  designation: Designation,
): string {
  if (check.message) {
    return check.message
  }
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

/** Where a failed check is looked into: who has yet to accept, or who holds the entity type. */
export function failureLink(
  check: ActivationCheck,
  designation: Designation,
): { label: string; href: string } | null {
  if (check.failure === 'E1') {
    return {
      label: copy.viewAcceptance,
      href: `${DESIGNATIONS_ROUTE}/${designation.id}`,
    }
  }
  return check.failure === 'E5' && check.incumbentId
    ? {
        label: copy.viewIncumbent,
        href: `${DESIGNATIONS_ROUTE}/${check.incumbentId}`,
      }
    : null
}

/** NDI grants entitlements and withdraws a clashing designation; the organisation does the rest. */
function resolverOf(check: ActivationCheck): Resolver {
  if (check.resolvedBy) {
    return check.resolvedBy
  }
  if (check.failure === 'E16') {
    return 'OFFICIAL'
  }
  return check.failure === 'E4' || check.failure === 'E5'
    ? 'NDI'
    : 'ORGANISATION'
}

function resolvedByText(
  check: ActivationCheck,
  designation: Designation,
): string {
  switch (resolverOf(check)) {
    case 'NDI':
      return copy.resolvedByNdi
    case 'OFFICIAL':
      return copy.resolvedByOfficial(officialOf(designation))
    default:
      return copy.resolvedByAuthority
  }
}

function heldBackText(
  { problem, reason }: HeldBack,
  designation: Designation,
): string {
  const authority = designation.organisation.name
  switch (problem) {
    case 'E17':
      return copy.e17(authority)
    case 'E18':
      return copy.e18
    case 'E19':
      return copy.e19(authority, reason ?? '')
    case 'E21':
      return copy.e21(authority)
    case 'NDI_ACCESS':
      return copy.ndiAccess(authority)
    case 'TAKEN_OFF':
      return designationCopy.review.delisted(authority)
    default:
      return copy.stillListed(authority)
  }
}

/** The platform's reason, unless the sentence above it already carries it. */
function platformSaid({ problem, reason }: HeldBack): string | null {
  return reason && problem !== 'E19' ? copy.platformSaid(reason) : null
}

/** The same facts as the screen, as text to send to whoever acts on them. */
export function detailsText(designation: Designation): string {
  const { activation, heldBack, organisation } = designation
  const failed = (activation ?? [])
    .filter((check) => check.result === 'FAIL')
    .map(
      (check) => `${copy.checks[check.id]}: ${failureText(check, designation)}`,
    )
  const stopped = heldBack
    ? [heldBackText(heldBack, designation), platformSaid(heldBack)]
    : []
  return [organisation.name, ...failed, ...stopped].filter(Boolean).join('\n')
}

const errorStyle = { color: 'var(--bhutanndi-text-danger)' }
const failedBorder = { borderColor: 'var(--bhutanndi-text-danger)' }

const RESULT = {
  PASS: { label: copy.pass, icon: 'check' },
  FAIL: { label: copy.fail, icon: 'close' },
  NOT_RUN: { label: copy.notRun, icon: 'info' },
} as const

const observedText = (check: ActivationCheck): string => {
  const observed =
    check.failure === 'E4' ? check.missing?.join(', ') : check.observed
  return observed ? `${copy.observed}: ${observed} · ` : ''
}

export function CheckRow({
  check,
  designation,
  busy,
  onGrant,
}: {
  check: ActivationCheck
  designation: Designation
  busy: boolean
  /** Only a sample can be granted what is missing from here. */
  onGrant?: () => void
}): React.JSX.Element {
  const failed = check.result === 'FAIL'
  const { label, icon } = RESULT[check.result]
  const link = failed ? failureLink(check, designation) : null
  return (
    <li
      className="border-bhutanndi-grid flex flex-col gap-2 rounded-xl border px-4 py-3.5"
      style={failed ? failedBorder : {}}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-bhutanndi-strong flex items-center gap-2.5 text-[14px] font-medium">
          {/* An icon and a word, never colour alone (SC 1.4.1). */}
          <span style={failed ? errorStyle : {}}>
            <Icon name={icon} size={16} strokeWidth={2} />
          </span>
          {copy.checks[check.id]}
        </span>
        <span
          className="border-bhutanndi-grid rounded-full border px-2.5 py-0.5 text-[12px] font-semibold"
          style={failed ? errorStyle : {}}
        >
          {label}
        </span>
      </div>
      {check.result === 'NOT_RUN' && check.message ? (
        <p className="text-bhutanndi-muted m-0 pl-[26px] text-[13.5px] leading-[1.6]">
          {check.message}
        </p>
      ) : null}
      {failed ? (
        <div className="flex flex-col gap-2 pl-[26px]">
          <p className="text-bhutanndi-faint m-0 text-[12.5px]">
            {observedText(check)}
            {resolvedByText(check, designation)}
          </p>
          <p className="text-bhutanndi-body m-0 text-[13.5px] leading-[1.6] break-words">
            {failureText(check, designation)}
          </p>
          {link ? (
            <Link
              href={link.href}
              className="ndi-plainlink text-bhutanndi-accent self-start text-[12.5px] font-medium"
            >
              {link.label}
            </Link>
          ) : null}
          {check.failure === 'E4' && onGrant ? (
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

/** Every check passed, and a later step stopped it (FLOW-ORG-02 steps 4 to 5). */
export function HeldBackNote({
  heldBack,
  designation,
}: {
  heldBack: HeldBack
  designation: Designation
}): React.JSX.Element {
  const said = platformSaid(heldBack)
  return (
    <div
      role="status"
      className="flex flex-col gap-2 rounded-xl border px-4 py-3.5"
      style={failedBorder}
    >
      <p className="text-bhutanndi-faint font-bhutanndi-mono m-0 text-[10px] tracking-[0.16em] uppercase">
        {isListingProblem(heldBack) ? copy.registryKicker : copy.accessKicker}
      </p>
      <p className="text-bhutanndi-faint m-0 text-[12.5px]">
        {copy.resolvedByNdi}
      </p>
      <p className="text-bhutanndi-body m-0 text-[13.5px] leading-[1.6]">
        {heldBackText(heldBack, designation)}
      </p>
      {said ? (
        <p className="text-bhutanndi-muted m-0 text-[13px] leading-[1.6] break-words">
          {said}
        </p>
      ) : null}
    </div>
  )
}
