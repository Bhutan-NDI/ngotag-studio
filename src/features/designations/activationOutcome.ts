/**
 * What the platform answers when a designation is submitted for activation
 * (`POST /platform/designations/:id/activate`, ngotag-platform #230;
 * FLOW-ORG-02 steps 3 to 5), and how it maps onto SCR-DSG-04. Free of React
 * and of the network, so it can be unit tested.
 */

import {
  type ActivationCheck,
  type CheckFailure,
  type CheckId,
  type Designation,
  type DesignationResult,
  type HeldBack,
  type HeldBackProblem,
  type Resolver,
  entityTypeLabel,
  passedChecks,
} from './designationContract'

import { designationCopy } from '@/config/copy/designations'

export interface PlatformCheck {
  check: CheckId
  status: 'PASSED' | 'FAILED' | 'NOT_CHECKED'
  code?: CheckFailure
  /** Written for NDI (FLOW-ORG-02 §6). */
  message: string
  observed?: Record<string, unknown>
}

type Step = 'CHECKS' | 'PRINCIPAL' | 'LISTING' | 'DID' | 'ACTIVATION'

interface Activated {
  outcome: 'ACTIVATED' | 'ALREADY_ACTIVE'
  designation: { activatedAt: string | null }
}

interface NotActivated {
  outcome: 'REFUSED' | 'RETRY' | 'UNDO_PENDING'
  step: Step
  reason: string
  /** On a refusal. */
  code?: string
  /** On a refusal by the checks. */
  report?: { results: PlatformCheck[] }
}

export type ActivationAnswer = Activated | NotActivated

const isActivated = (answer: ActivationAnswer): answer is Activated =>
  answer.outcome === 'ACTIVATED' || answer.outcome === 'ALREADY_ACTIVE'

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value ? value : undefined
}

/** What a failed check found, for the wording that names it. */
function detailOf({
  code,
  message,
  observed = {},
}: PlatformCheck): Partial<ActivationCheck> {
  // Where the specification's sentence doesn't fit, the platform's own is
  // shown: this is the one screen that names the mechanics (UXD-19).
  const said = (resolvedBy: Resolver): Partial<ActivationCheck> => ({
    message,
    resolvedBy,
  })
  switch (code) {
    case 'E1':
      if (!observed.principal) {
        return {}
      }
      return said(
        observed.principal === 'NOT_CONFIGURED' ? 'NDI' : 'ORGANISATION',
      )
    case 'E2':
      return {}
    case 'E3': {
      const method = text(observed.method)
      const { noIdentity, unknownNetwork } = designationCopy.activation
      return method === 'ethr'
        ? {
            unseeded: true,
            observed: text(observed.namespace) ?? unknownNetwork,
          }
        : { observed: method ? `did:${method}` : noIdentity }
    }
    case 'E4':
      return Array.isArray(observed.missing)
        ? { missing: observed.missing.map(String) }
        : said('NDI')
    case 'E5': {
      const incumbent = (observed.incumbent ?? {}) as Record<string, unknown>
      const entityType = text(incumbent.entityType)
      return entityType
        ? {
            incumbent:
              text(incumbent.organisationName) ??
              designationCopy.activation.anotherAuthority,
            incumbentEntityType: entityTypeLabel(entityType).toLowerCase(),
            incumbentId: text(incumbent.designationId),
          }
        : said('NDI')
    }
    case 'E16':
      // Only other accounts' roles are the official's to change; an unread
      // sign-in client, or an official who isn't the owner, is NDI's.
      return said(Number(observed.othersCount) > 0 ? 'OFFICIAL' : 'NDI')
    default:
      return said('NDI')
  }
}

function toCheck(row: PlatformCheck): ActivationCheck {
  if (row.status === 'PASSED') {
    return { id: row.check, result: 'PASS' }
  }
  if (row.status === 'NOT_CHECKED') {
    return { id: row.check, result: 'NOT_RUN', message: row.message }
  }
  return {
    id: row.check,
    result: 'FAIL',
    ...(row.code ? { failure: row.code } : {}),
    ...detailOf(row),
  }
}

/** The approval (P1) isn't one of the screen's checks, so it shows only if it fails. */
const toChecks = (rows: PlatformCheck[]): ActivationCheck[] =>
  rows
    .filter((row) => row.check !== 'P1' || row.status !== 'PASSED')
    .map(toCheck)

const LISTING_REFUSALS: Record<string, HeldBackProblem> = {
  E18: 'E18',
  E19: 'E19',
  E21: 'E21',
}

function heldBackOf(answer: NotActivated): HeldBack {
  const { reason } = answer
  if (answer.outcome === 'UNDO_PENDING') {
    return { problem: 'STILL_LISTED', reason }
  }
  if (answer.step === 'PRINCIPAL') {
    return { problem: 'NDI_ACCESS', reason }
  }
  if (answer.outcome === 'RETRY') {
    return { problem: 'E17', reason }
  }
  return answer.step === 'LISTING'
    ? { problem: LISTING_REFUSALS[answer.code ?? ''] ?? 'E19', reason }
    : { problem: 'TAKEN_OFF', reason }
}

/** The designation as it stands after the platform's answer, given at `at`. */
export function applyActivation(
  designation: Designation,
  answer: ActivationAnswer,
  at: string,
): DesignationResult<Designation> {
  const ran = {
    ...designation,
    checkedAt: at,
    activation: passedChecks(designation.kind),
    heldBack: null,
  }
  if (isActivated(answer)) {
    return {
      ok: true,
      value: {
        ...ran,
        status: 'ACTIVE',
        activatedAt: answer.designation.activatedAt ?? at,
      },
    }
  }
  // Another submission has it: nothing was checked for this one.
  if (answer.outcome === 'RETRY' && answer.step === 'ACTIVATION') {
    return { ok: false, problem: 'ALREADY_RUNNING' }
  }
  // Nothing failed: a check couldn't read what it checks (ngotag-platform #237).
  if (answer.outcome === 'RETRY' && answer.step === 'CHECKS') {
    return { ok: false, problem: 'CHECKS_UNREAD' }
  }
  if (answer.outcome === 'REFUSED' && answer.step === 'CHECKS') {
    return {
      ok: true,
      value: { ...ran, activation: toChecks(answer.report?.results ?? []) },
    }
  }
  return { ok: true, value: { ...ran, heldBack: heldBackOf(answer) } }
}
