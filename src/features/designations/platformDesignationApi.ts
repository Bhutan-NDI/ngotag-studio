import { type ActivationAnswer, applyActivation } from './activationOutcome'
import type { Designation, DesignationResult } from './designationContract'
import {
  type Names,
  type PlatformDesignationRow,
  isPlatformId,
  legalBasisText,
  toAdminDesignation,
} from './platformDesignation'
import { axiosGet, axiosPost } from '@/services/apiRequests'

import type { AxiosResponse } from 'axios'
import type { ProposeInput } from './designationApi'
import { apiRoutes } from '@/config/apiRoutes'
import { getHeaderConfigs } from '@/config/GetHeaderConfigs'
import { listInvitations } from '@/features/platformInvitations/invitationApi'
import { problemOf } from './authorityDesignation'
import { toApiFailure } from '@/features/signup/signupContract'

/**
 * The NDI administrator's calls (ngotag-platform #204): SCR-DSG-01, SCR-DSG-02
 * and the list. The platform decides every rule again: who is a platform
 * admin, that a second one approves, and that their identity is confirmed.
 *
 * It decides only on a designation of an existing organisation (Kind E). One
 * of a new organisation is approved, refused and ended on its invitation.
 */

const PLATFORM = '/platform/designations'
const PAGE_SIZE = 100 // the platform's maximum
const MAX_PAGES = 20 // a safety stop

const path = (id: string, action?: string): string =>
  `${PLATFORM}/${encodeURIComponent(id)}${action ? `/${action}` : ''}`

async function ask<T>(
  request: Promise<AxiosResponse>,
): Promise<DesignationResult<T>> {
  try {
    const response = await request
    return { ok: true, value: response.data?.data as T }
  } catch (error) {
    return { ok: false, problem: problemOf(toApiFailure(error)) }
  }
}

const get = <T>(url: string): Promise<DesignationResult<T>> =>
  ask(axiosGet({ url, config: getHeaderConfigs() }))

const post = <T>(
  url: string,
  payload: object = {},
): Promise<DesignationResult<T>> =>
  ask(
    axiosPost({
      url,
      payload,
      config: getHeaderConfigs(),
    }),
  )

export interface NamedOrganisation {
  id: string
  name: string
}

/**
 * The organisations that can be named on a proposal. The platform lists only
 * those this account belongs to; ngotag-platform #138 would list them all.
 * It answers 404 when there are none.
 */
export async function listMyOrganisations(): Promise<
  DesignationResult<NamedOrganisation[]>
> {
  const all: NamedOrganisation[] = []
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    // eslint-disable-next-line no-await-in-loop -- each page follows the last
    const result = await get<{
      organizations?: NamedOrganisation[]
      totalPages?: number
    }>(
      `${apiRoutes.organizations.getAll}?pageNumber=${page}&pageSize=${PAGE_SIZE}&search=`,
    )
    if (!result.ok) {
      return result.problem === 'NOT_FOUND' ? { ok: true, value: all } : result
    }
    const found = result.value?.organizations ?? []
    all.push(...found.map(({ id, name }) => ({ id, name })))
    if (found.length === 0 || page >= (result.value?.totalPages ?? 1)) {
      break
    }
  }
  return { ok: true, value: all }
}

/**
 * What Studio can find out about the ids in these rows: the account's own
 * organisations, and the invitation list, which names a new organisation and
 * whoever sent each invitation. A name that can't be found is left out; the
 * screens say so rather than fail.
 */
async function namesFor(
  rows: PlatformDesignationRow[],
  viewerId: string | null,
): Promise<Names> {
  const needsOrganisation = rows.some(
    (row) => row.orgId && !row.organisationName,
  )
  const unnamed = (id: string | null, sent?: string | null): boolean =>
    id !== null && id !== viewerId && !sent
  const needsInvitation = rows.some(
    (row) =>
      (row.kind === 'NEW_ORGANISATION' && !row.organisationName) ||
      unnamed(row.createdBy, row.proposedByName) ||
      unnamed(row.approvedBy, row.approvedByName) ||
      unnamed(row.infoRequestedBy) ||
      unnamed(row.withdrawnBy),
  )
  const [mine, invitations] = await Promise.all([
    needsOrganisation ? listMyOrganisations() : null,
    needsInvitation ? listInvitations() : null,
  ])
  const organisations = new Map<string, string>()
  if (mine?.ok) {
    mine.value.forEach(({ id, name }) => organisations.set(id, name))
  }
  const invited = new Map<string, string>()
  const administrators = new Map<string, string>()
  if (invitations?.ok) {
    invitations.value.forEach((item) => {
      if (item.designationId && item.orgName) {
        invited.set(item.designationId, item.orgName)
      }
      if (item.createdByName) {
        administrators.set(item.createdBy, item.createdByName)
      }
    })
  }
  return { viewerId, organisations, invited, administrators }
}

async function named(
  answer: DesignationResult<PlatformDesignationRow>,
  viewerId: string | null,
): Promise<DesignationResult<Designation>> {
  if (!answer.ok) {
    return answer
  }
  const names = await namesFor([answer.value], viewerId)
  return { ok: true, value: toAdminDesignation(answer.value, names) }
}

/** Every designation, or every one in a status, newest proposal first. */
export async function listPlatformDesignations(
  viewerId: string | null,
  status?: Designation['status'],
): Promise<DesignationResult<Designation[]>> {
  const rows = new Map<string, PlatformDesignationRow>()
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const query = new URLSearchParams({
      pageNumber: String(page),
      pageSize: String(PAGE_SIZE),
      ...(status ? { status } : {}),
    })
    // eslint-disable-next-line no-await-in-loop -- each page follows the last
    const result = await get<{
      items?: PlatformDesignationRow[]
      total?: number
    }>(`${PLATFORM}?${query.toString()}`)
    if (!result.ok) {
      return result
    }
    const items = result.value?.items ?? []
    // Pages read one after another can overlap when something was just added.
    items.forEach((row) => rows.set(row.id, row))
    if (
      items.length === 0 ||
      page * PAGE_SIZE >= (result.value?.total ?? items.length)
    ) {
      break
    }
  }
  const all = Array.from(rows.values())
  const names = await namesFor(all, viewerId)
  return { ok: true, value: all.map((row) => toAdminDesignation(row, names)) }
}

export async function readPlatformDesignation(
  id: string,
  viewerId: string | null,
): Promise<DesignationResult<Designation>> {
  if (!isPlatformId(id)) {
    return { ok: false, problem: 'NOT_FOUND' }
  }
  return named(await get(path(id)), viewerId)
}

/** SCR-DSG-01. The proposal waits for a second administrator. */
export const proposePlatformDesignation = (
  input: ProposeInput,
): Promise<DesignationResult<PlatformDesignationRow>> =>
  post(PLATFORM, {
    orgId: input.organisationId,
    officialEmail: input.official.email,
    officialName: input.official.name,
    legalBasis: legalBasisText(input.legalBasis, input.legalReference),
    scope: input.scope,
  })

/** What an administrator can do to a designation, for the account reading it. */
export interface AdminDecisions {
  approve: (id: string) => Promise<DesignationResult<Designation>>
  refuse: (
    id: string,
    reason: string,
  ) => Promise<DesignationResult<Designation>>
  ask: (id: string, question: string) => Promise<DesignationResult<Designation>>
  reply: (id: string, answer: string) => Promise<DesignationResult<Designation>>
  withdraw: (
    id: string,
    reason: string,
  ) => Promise<DesignationResult<Designation>>
  /**
   * SCR-DSG-04: runs the checks and, if every one passes, switches it on. The
   * platform keeps no results to read later, so the answer is put on the
   * designation it was given.
   */
  activate: (
    designation: Designation,
  ) => Promise<DesignationResult<Designation>>
}

export const platformDecisions = (viewerId: string | null): AdminDecisions => {
  const change = async (
    id: string,
    action: string,
    payload?: object,
  ): Promise<DesignationResult<Designation>> =>
    named(await post(path(id, action), payload), viewerId)
  return {
    approve: (id) => change(id, 'approve'),
    refuse: (id, reason) => change(id, 'refuse', { reason }),
    ask: (id, question) => change(id, 'information-request', { question }),
    reply: (id, answer) => change(id, 'information-response', { answer }),
    withdraw: (id, reason) => change(id, 'withdraw', { reason }),
    activate: async (designation): Promise<DesignationResult<Designation>> => {
      const answer = await post<ActivationAnswer>(
        path(designation.id, 'activate'),
      )
      if (answer.ok) {
        return applyActivation(
          designation,
          answer.value,
          new Date().toISOString(),
        )
      }
      // It may have run, and even switched on, before the answer was lost.
      return answer.problem === 'UNREACHABLE'
        ? { ok: false, problem: 'UNKNOWN_OUTCOME' }
        : answer
    },
  }
}

/** Sends the official's invitation email again, while it waits for them. */
export const resendHandoverEmail = (
  id: string,
): Promise<DesignationResult<{ emailSent: boolean }>> =>
  post(path(id, 'handover-invitation/resend'))
