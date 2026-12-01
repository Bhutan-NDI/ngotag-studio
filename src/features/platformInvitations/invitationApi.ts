import type {
  CreateInvitationInput,
  CreateInvitationResult,
  InvitationKind,
  InvitationStatus,
  InviteeView,
  OrganisationInvitation,
} from './invitationContract'
import { axiosGet, axiosPost } from '@/services/apiRequests'

import type { ApiResult } from '@/features/signup/signupApi'
import { getHeaderConfigs } from '@/config/GetHeaderConfigs'
import { toApiFailure } from '@/features/signup/signupContract'

/**
 * Kind O and Kind A invitation calls (FLOW-ONB-02 v0.8 §7.2), as served by
 * ngotag-platform PR #157. Every call keeps the platform's error code, so a
 * screen can show the exact path (E1–E18) rather than a generic message.
 */

const PLATFORM = '/platform/organisation-invitations'
const INVITEE = '/users/organisation-invitations'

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

const path = (base: string, id: string, action?: string): string =>
  `${base}/${encodeURIComponent(id)}${action ? `/${action}` : ''}`

/** SCR-INV-01 — step 1. Idempotent on (email, purpose). */
export const createInvitation = (
  input: CreateInvitationInput,
): Promise<ApiResult<CreateInvitationResult>> => post(PLATFORM, input)

/** SCR-INV-02 — step 2, by a Platform Admin other than the inviter. */
export const approveInvitation = (
  id: string,
): Promise<ApiResult<CreateInvitationResult>> =>
  post(path(PLATFORM, id, 'approve'))

/** SCR-INV-02 — E16: the reason is required and the inviter is shown it. */
export const rejectInvitation = (
  id: string,
  reason: string,
): Promise<ApiResult<OrganisationInvitation>> =>
  post(path(PLATFORM, id, 'reject'), { reason })

/** SCR-INV-02 — A3: the approver's question; the deadline keeps running. */
export const askAboutInvitation = (
  id: string,
  question: string,
): Promise<ApiResult<OrganisationInvitation>> =>
  post(path(PLATFORM, id, 'information-request'), { question })

/** SCR-INV-03 — A3: the inviter's reply. */
export const replyAboutInvitation = (
  id: string,
  answer: string,
): Promise<ApiResult<OrganisationInvitation>> =>
  post(path(PLATFORM, id, 'information-response'), { answer })

/** SCR-INV-04 — the invitee reads their invitation (S3: own verified address only). */
export const readMyInvitation = (id: string): Promise<ApiResult<InviteeView>> =>
  get(path(INVITEE, id))

/** SCR-INV-04 — accept or decline (step 7, A2). */
export const respondToInvitation = (
  id: string,
  decision: 'ACCEPT' | 'DECLINE',
): Promise<ApiResult<InviteeView>> => post(path(INVITEE, id), { decision })

/*
 * PROPOSED, not yet in §7.2: the admin list, resend and revoke that SCR-INV-02
 * and SCR-INV-03 need. Sanjeep's proposed shapes, waiting on the Tech Lead's
 * agreement. Until they exist the screens show the list as unavailable.
 */

export interface InvitationListFilter {
  status?: InvitationStatus
  kind?: InvitationKind
}

export const listInvitations = (
  filter: InvitationListFilter = {},
): Promise<ApiResult<OrganisationInvitation[]>> => {
  const query = new URLSearchParams()
  if (filter.status) {
    query.set('status', filter.status)
  }
  if (filter.kind) {
    query.set('kind', filter.kind)
  }
  const qs = query.toString()
  return get(`${PLATFORM}${qs ? `?${qs}` : ''}`)
}

export const resendInvitation = (
  id: string,
): Promise<ApiResult<CreateInvitationResult>> =>
  post(path(PLATFORM, id, 'resend'))

export const revokeInvitation = (
  id: string,
  reason?: string,
): Promise<ApiResult<OrganisationInvitation>> =>
  post(path(PLATFORM, id, 'revoke'), reason ? { reason } : {})
