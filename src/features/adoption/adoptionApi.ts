import type {
  AdoptionDraft,
  AdoptionVersion,
  AuthorityConsole,
  Objection,
} from './adoptionContract'
import { axiosGet, axiosPost } from '@/services/apiRequests'
import {
  isAdoptionMocked,
  mockAdopt,
  mockPauseNdiAccess,
  mockRaiseObjection,
  mockReadConsole,
  mockReadDraft,
  mockStopEntityType,
  mockWithdrawObjection,
} from './mockAdoption'

import type { ApiResult } from '@/features/signup/signupApi'
import { getHeaderConfigs } from '@/config/GetHeaderConfigs'
import { toApiFailure } from '@/features/signup/signupContract'

/**
 * The calls the adoption screens make (FLOW-ORG-03 §7.2). PROPOSED: none of
 * these routes exists on the platform yet — they are what the screens need
 * from "Part 2 — Build the adoption records". Every call is scoped to the
 * authority's own organisation, and the platform must refuse anyone but its
 * OWNER for the writes, at the API and not only here (FLOW-ORG-03 P2, AC-02).
 *
 * While NEXT_PUBLIC_ADOPTION_MOCK is 'true' they answer from mockAdoption.ts.
 */

const base = (orgId: string): string =>
  `/orgs/${encodeURIComponent(orgId)}/foundational`

async function get<T>(url: string): Promise<ApiResult<T>> {
  try {
    const response = await axiosGet({ url, config: getHeaderConfigs() })
    return { ok: true, value: response.data?.data as T }
  } catch (error) {
    return { ok: false, failure: toApiFailure(error) }
  }
}

async function post<T>(url: string, payload?: object): Promise<ApiResult<T>> {
  try {
    const response = await axiosPost({
      url,
      payload: (payload ?? {}) as Record<never, unknown>,
      config: getHeaderConfigs(),
    })
    return { ok: true, value: response.data?.data as T }
  } catch (error) {
    return { ok: false, failure: toApiFailure(error) }
  }
}

/** SCR-ADO-03 — every entity type in scope, what is adopted, NDI's access. */
export function readAuthorityConsole(
  orgId: string,
): Promise<ApiResult<AuthorityConsole>> {
  return isAdoptionMocked ? mockReadConsole() : get(`${base(orgId)}/console`)
}

/** SCR-ADO-01, SCR-ADO-02 — the draft for one entity type, and any objection. */
export function readAdoptionDraft(
  orgId: string,
  entityType: string,
): Promise<ApiResult<{ draft: AdoptionDraft; objection: Objection | null }>> {
  return isAdoptionMocked
    ? mockReadDraft(entityType)
    : get(`${base(orgId)}/drafts/${encodeURIComponent(entityType)}`)
}

/**
 * SCR-ADO-02 — step 4: schema, request and authorisation in one transaction.
 * `version` is the draft's, so adopting a draft that changed underneath the
 * officer is refused rather than adopting something they didn't read.
 */
export function adoptEntityType(
  orgId: string,
  entityType: string,
  version: number,
): Promise<ApiResult<AdoptionVersion>> {
  return isAdoptionMocked
    ? mockAdopt(entityType, version)
    : post(`${base(orgId)}/adoptions`, { entityType, version })
}

/**
 * SCR-ADO-04 — option B (A2), or option C's first half (A1): the adoption
 * set moves to WITHDRAWN. `prepareNextVersion` asks NDI for the next draft.
 *
 * For integration: NDI may not have drafted that next version when the
 * officer clicks "Review the new version". The draft read then answers 404,
 * and the review shows its "NDI is preparing it" state rather than an error.
 */
export function stopEntityType(
  orgId: string,
  entityType: string,
  prepareNextVersion: boolean,
): Promise<ApiResult<AdoptionVersion>> {
  return isAdoptionMocked
    ? mockStopEntityType(entityType, prepareNextVersion)
    : post(
        `${base(orgId)}/adoptions/${encodeURIComponent(entityType)}/withdraw`,
        { prepareNextVersion },
      )
}

/**
 * SCR-ADO-04 — option A (A3): one control with removing the service account
 * in the members list (FLOW-ORG-02 E8, EW-FLOW5-SD §4.4).
 */
export function pauseNdiAccess(orgId: string): Promise<ApiResult<null>> {
  return isAdoptionMocked
    ? mockPauseNdiAccess()
    : post(`${base(orgId)}/ndi-access/pause`)
}

/** SCR-ADO-01 — A5. `entityType` null is a general objection. */
export function raiseObjection(
  orgId: string,
  entityType: string | null,
  note: string,
): Promise<ApiResult<Objection>> {
  return isAdoptionMocked
    ? mockRaiseObjection(entityType, note)
    : post(`${base(orgId)}/objections`, { entityType, note })
}

/** SCR-ADO-01 — the officer withdraws their own objection (A5). */
export function withdrawObjection(
  orgId: string,
  objectionId: string,
): Promise<ApiResult<null>> {
  return isAdoptionMocked
    ? mockWithdrawObjection(objectionId)
    : post(
        `${base(orgId)}/objections/${encodeURIComponent(objectionId)}/withdraw`,
      )
}
