import {
  type AuthorityDesignationView,
  problemOf,
  toDesignation,
} from './authorityDesignation'
import type { Designation, DesignationResult } from './designationContract'
import { axiosGet, axiosPost } from '@/services/apiRequests'

import type { AxiosResponse } from 'axios'
import { getHeaderConfigs } from '@/config/GetHeaderConfigs'
import { toApiFailure } from '@/features/signup/signupContract'

/**
 * The authority's own calls (ngotag-platform #200), scoped to its
 * organisation: SCR-DSG-03 and SCR-DSG-05. Any member may read; the platform
 * refuses a decision from anyone but an owner who has confirmed their
 * identity. The NDI administrator's calls are in `platformDesignationApi.ts`.
 */

const path = (orgId: string, id?: string, action?: string): string =>
  ['/orgs', orgId, 'designations', id, action]
    .filter((part): part is string => part !== undefined)
    .map((part, index) => (index === 0 ? part : encodeURIComponent(part)))
    .join('/')

async function answer<Raw, T>(
  request: Promise<AxiosResponse>,
  map: (raw: Raw) => T,
): Promise<DesignationResult<T>> {
  try {
    const response = await request
    return { ok: true, value: map(response.data?.data as Raw) }
  } catch (error) {
    return { ok: false, problem: problemOf(toApiFailure(error)) }
  }
}

/** Every designation NDI has approved for the organisation, newest first. */
export const listAuthorityDesignations = (
  orgId: string,
): Promise<DesignationResult<Designation[]>> =>
  answer(
    axiosGet({ url: path(orgId), config: getHeaderConfigs() }),
    (views: AuthorityDesignationView[]) => views.map(toDesignation),
  )

export const readAuthorityDesignation = (
  orgId: string,
  id: string,
): Promise<DesignationResult<Designation>> =>
  answer(
    axiosGet({ url: path(orgId, id), config: getHeaderConfigs() }),
    toDesignation,
  )

/** Accepts and grants NDI's access; for a new organisation, only the grant. */
export const acceptAuthorityDesignation = (
  orgId: string,
  id: string,
): Promise<DesignationResult<Designation>> =>
  answer(
    axiosPost({
      url: path(orgId, id, 'accept'),
      payload: {},
      config: getHeaderConfigs(),
    }),
    toDesignation,
  )

/** FLOW-ORG-03 A3: NDI's service account leaves the organisation at once. */
export const removeNdiAccess = (
  orgId: string,
  id: string,
): Promise<DesignationResult<Designation>> =>
  answer(
    axiosPost({
      url: path(orgId, id, 'remove-ndi-access'),
      payload: {},
      config: getHeaderConfigs(),
    }),
    toDesignation,
  )

/** FLOW-ORG-03 A4. After NDI_NOT_ACCEPTED, sending it again finishes it. */
export const restoreNdiAccess = (
  orgId: string,
  id: string,
): Promise<DesignationResult<Designation>> =>
  answer(
    axiosPost({
      url: path(orgId, id, 'restore-ndi-access'),
      payload: {},
      config: getHeaderConfigs(),
    }),
    toDesignation,
  )

/** Ends it with the officer's reason, and NDI is told. */
export const declineAuthorityDesignation = (
  orgId: string,
  id: string,
  reason: string,
): Promise<DesignationResult<Designation>> =>
  answer(
    axiosPost({
      url: path(orgId, id, 'decline'),
      payload: { reason },
      config: getHeaderConfigs(),
    }),
    toDesignation,
  )
