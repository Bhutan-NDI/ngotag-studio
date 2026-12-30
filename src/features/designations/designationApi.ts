/**
 * The sample designations, answered from `designationMock.ts`. The screens use
 * the platform (`platformDesignationApi.ts` for the administrator,
 * `authorityDesignationApi.ts` for the authority) and come here only for an
 * address that names a sample: `/platform/designations/dsg-…`, or `?org=` on
 * the authority's screens.
 *
 * They stay because the platform has no route for the activation checks yet
 * (SCR-DSG-04). When it has, delete this file and the mock, with:
 * - `MOCK_SELF_ID` in `designationContract.ts` and `isSampleId`;
 * - the sample halves of `useDesignations.ts` and
 *   `useAuthorityDesignations.ts`, and `MockPreview.tsx`.
 */

import {
  type Designation,
  type DesignationResult,
  MOCK_SELF_ID,
  type Official,
  type ScopePair,
  isProposer,
  passedChecks,
  stageOf,
} from './designationContract'
import {
  MOCK_PASSES_ON_ACCEPT,
  MOCK_PASSES_ON_RERUN,
  mockStore,
} from './designationMock'
import { UNREAD_ON_RERUN } from './designationMockActivation'

const wait = (ms = 250): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms))

const ok = <T>(value: T): DesignationResult<T> => ({ ok: true, value })
const fail = <T>(
  problem: Extract<DesignationResult<T>, { ok: false }>['problem'],
): DesignationResult<T> => ({ ok: false, problem })

/** DUMMY: the signed-in administrator or officer. The platform knows this. */
const YOU = { id: MOCK_SELF_ID, name: 'You' }
const stamp = (): string => new Date().toISOString()

export interface ProposeInput {
  organisationId: string
  /** Kind E: the official NDI agreed with, invited as owner on approval. */
  official: Official
  scope: ScopePair[]
  legalBasis: string
  legalReference: string
}

export async function listDesignations(): Promise<
  DesignationResult<Designation[]>
> {
  await wait()
  return ok(
    [...mockStore.all()].sort((a, b) =>
      b.proposedAt.localeCompare(a.proposedAt),
    ),
  )
}

export async function getDesignation(
  id: string,
): Promise<DesignationResult<Designation>> {
  await wait()
  const found = mockStore.find(id)
  return found ? ok(found) : fail('NOT_FOUND')
}

/** SCR-DSG-02. Never the proposer (E7), and the platform checks it again. */
export async function approveDesignation(
  id: string,
): Promise<DesignationResult<Designation>> {
  await wait(400)
  const found = mockStore.find(id)
  if (!found) {
    return fail('NOT_FOUND')
  }
  if (stageOf(found) !== 'AWAITING_APPROVAL') {
    return fail('WRONG_STATE')
  }
  if (isProposer(found, YOU.id)) {
    return fail('SELF_APPROVAL')
  }
  return ok(
    mockStore.replace({ ...found, approvedBy: YOU, approvedAt: stamp() }),
  )
}

/** FLOW-ORG-02 E12: withdrawn with the approver's reason; the proposer is told. */
export async function refuseDesignation(
  id: string,
  reason: string,
): Promise<DesignationResult<Designation>> {
  await wait(400)
  const found = mockStore.find(id)
  if (!found) {
    return fail('NOT_FOUND')
  }
  if (stageOf(found) !== 'AWAITING_APPROVAL') {
    return fail('WRONG_STATE')
  }
  if (isProposer(found, YOU.id)) {
    return fail('SELF_APPROVAL')
  }
  return ok(
    mockStore.replace({
      ...found,
      status: 'WITHDRAWN',
      withdrawnBy: YOU,
      withdrawnAt: stamp(),
      withdrawReason: reason,
    }),
  )
}

/** FLOW-ORG-02 A1: asking changes nothing; the proposal stays open. */
export async function askAboutDesignation(
  id: string,
  question: string,
): Promise<DesignationResult<Designation>> {
  await wait(300)
  const found = mockStore.find(id)
  if (!found) {
    return fail('NOT_FOUND')
  }
  if (stageOf(found) !== 'AWAITING_APPROVAL') {
    return fail('WRONG_STATE')
  }
  return ok(
    mockStore.replace({
      ...found,
      infoRequest: { by: YOU, question, at: stamp() },
    }),
  )
}

/** FLOW-ORG-02 A3: one administrator, with a reason, before activation. */
export async function withdrawDesignation(
  id: string,
  reason: string,
): Promise<DesignationResult<Designation>> {
  await wait(400)
  const found = mockStore.find(id)
  if (!found) {
    return fail('NOT_FOUND')
  }
  if (found.status !== 'PENDING') {
    return fail('WRONG_STATE')
  }
  return ok(
    mockStore.replace({
      ...found,
      status: 'WITHDRAWN',
      withdrawnBy: YOU,
      withdrawnAt: stamp(),
      withdrawReason: reason,
    }),
  )
}

/**
 * SCR-DSG-03, accepting. Grants NDI's service account its access and runs the
 * activation checks. Dummy: unless the designation is listed as passing, the
 * entitlements check fails, so NDI has something to grant on SCR-DSG-04.
 */
export async function acceptDesignation(
  id: string,
): Promise<DesignationResult<Designation>> {
  await wait(600)
  const found = mockStore.find(id)
  if (!found) {
    return fail('NOT_FOUND')
  }
  if (stageOf(found) !== 'AWAITING_AUTHORITY') {
    return fail('WRONG_STATE')
  }
  const accepted = {
    ...found,
    acceptedBy: { id: `owner-${found.organisation.id}`, name: found.ownerName },
    acceptedAt: stamp(),
    ndiAccess: 'GRANTED' as const,
  }
  if (MOCK_PASSES_ON_ACCEPT.has(id)) {
    return ok(
      mockStore.replace({
        ...accepted,
        status: 'ACTIVE',
        activatedAt: stamp(),
        activation: passedChecks(found.kind),
        heldBack: null,
      }),
    )
  }
  return ok(
    mockStore.replace({
      ...accepted,
      activation: [
        { id: 'P2', result: 'PASS' },
        { id: 'P3', result: 'PASS' },
        { id: 'P4', result: 'PASS' },
        {
          id: 'P5',
          result: 'FAIL',
          failure: 'E4',
          missing: ['schemaCreate'],
        },
        { id: 'P6', result: 'PASS' },
        ...(found.kind === 'E'
          ? [{ id: 'P8' as const, result: 'PASS' as const }]
          : []),
      ],
    }),
  )
}

/**
 * SCR-DSG-04, "Grant them": NDI gives the organisation the entitlements it was
 * missing (E4), and the checks run again. Nothing but the entitlements changes.
 */
export async function grantEntitlements(
  id: string,
): Promise<DesignationResult<Designation>> {
  await wait(700)
  const found = mockStore.find(id)
  if (!found) {
    return fail('NOT_FOUND')
  }
  if (stageOf(found) !== 'AWAITING_ACTIVATION') {
    return fail('WRONG_STATE')
  }
  // Only an entitlement can be granted; any other failure is someone else's to fix.
  const others = (found.activation ?? []).filter(
    (check) => check.result === 'FAIL' && check.failure !== 'E4',
  )
  if (others.length > 0) {
    return ok(found)
  }
  return ok(
    mockStore.replace({
      ...found,
      status: 'ACTIVE',
      activatedAt: stamp(),
      activation: passedChecks(found.kind),
      heldBack: null,
    }),
  )
}

/**
 * DUMMY, sample only: the official accepts the OWNER invitation sent on
 * approval (FLOW-ORG-02 A1a) and becomes the organisation's owner. On the
 * platform this happens on their side; the review screen offers it so a sample
 * can move on. Delete at API integration, with OwnershipSampleControls.
 */
export async function takeOwnershipSample(
  id: string,
): Promise<DesignationResult<Designation>> {
  await wait(300)
  const found = mockStore.find(id)
  if (!found) {
    return fail('NOT_FOUND')
  }
  if (stageOf(found) !== 'AWAITING_OWNERSHIP') {
    return fail('WRONG_STATE')
  }
  return ok(
    mockStore.replace({
      ...found,
      ownershipTakenAt: stamp(),
      ownerName: found.official?.name ?? found.ownerName,
    }),
  )
}

/**
 * DUMMY, sample only: the official declines the OWNER invitation (E14). The
 * designation ends and nothing changes in the organisation. Delete at API
 * integration, with OwnershipSampleControls.
 */
export async function declineOwnershipSample(
  id: string,
): Promise<DesignationResult<Designation>> {
  await wait(300)
  const found = mockStore.find(id)
  if (!found) {
    return fail('NOT_FOUND')
  }
  if (stageOf(found) !== 'AWAITING_OWNERSHIP') {
    return fail('WRONG_STATE')
  }
  const at = stamp()
  return ok(
    mockStore.replace({
      ...found,
      status: 'WITHDRAWN',
      withdrawnBy: {
        id: `official-${found.organisation.id}`,
        name: found.official?.name ?? found.ownerName,
      },
      withdrawnAt: at,
      withdrawReason: null,
      ownershipDeclinedAt: at,
    }),
  )
}

/** SCR-DSG-03, declining: nothing is created, and NDI is told. */
export async function declineDesignation(
  id: string,
  reason: string,
): Promise<DesignationResult<Designation>> {
  await wait(400)
  const found = mockStore.find(id)
  if (!found) {
    return fail('NOT_FOUND')
  }
  if (stageOf(found) !== 'AWAITING_AUTHORITY') {
    return fail('WRONG_STATE')
  }
  return ok(
    mockStore.replace({
      ...found,
      status: 'WITHDRAWN',
      withdrawnBy: YOU,
      withdrawnAt: stamp(),
      withdrawReason: reason,
      declinedByAuthority: true,
    }),
  )
}

/** SCR-DSG-04, "Re-run checks". Dummy: one designation passes the second time. */
export async function rerunActivation(
  id: string,
): Promise<DesignationResult<Designation>> {
  await wait(900)
  const found = mockStore.find(id)
  if (!found) {
    return fail('NOT_FOUND')
  }
  if (stageOf(found) !== 'AWAITING_ACTIVATION') {
    return fail('WRONG_STATE')
  }
  if (id === UNREAD_ON_RERUN) {
    return fail('CHECKS_UNREAD')
  }
  if (!MOCK_PASSES_ON_RERUN.has(id)) {
    return ok(found)
  }
  return ok(
    mockStore.replace({
      ...found,
      status: 'ACTIVE',
      activatedAt: stamp(),
      activation: passedChecks(found.kind),
      heldBack: null,
    }),
  )
}

/** SCR-DSG-05: NDI's access, removed or turned back on by the owner. */
async function setNdiAccessSample(
  id: string,
  ndiAccess: Designation['ndiAccess'],
): Promise<DesignationResult<Designation>> {
  await wait(400)
  const found = mockStore.find(id)
  if (!found) {
    return fail('NOT_FOUND')
  }
  if (found.status !== 'ACTIVE' || found.ndiAccess === ndiAccess) {
    return fail('WRONG_STATE')
  }
  return ok(
    mockStore.replace({ ...found, ndiAccess, ndiAccessChangedAt: stamp() }),
  )
}

export const removeNdiAccessSample = (
  id: string,
): Promise<DesignationResult<Designation>> => setNdiAccessSample(id, 'REMOVED')

export const restoreNdiAccessSample = (
  id: string,
): Promise<DesignationResult<Designation>> => setNdiAccessSample(id, 'GRANTED')
