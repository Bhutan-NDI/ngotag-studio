import {
  type IdentityConfirmationResult,
  type IdentityConfirmationStart,
  type IdentityConfirmationStatusView,
  resultFromStatusView,
} from '@/features/identity/identityConfirmation'
import { axiosGet, axiosPost } from '@/services/apiRequests'
import {
  isIdentityConfirmationMocked,
  mockCancelIdentityConfirmation,
  mockCompleteIdentityConfirmation,
  mockGetIdentityConfirmation,
  mockStartIdentityConfirmation,
} from '@/features/identity/mockIdentityConfirmation'

import { apiRoutes } from '@/config/apiRoutes'
import { getHeaderConfigs } from '@/config/GetHeaderConfigs'

/**
 * "Confirm your identity" calls, as ngotag-platform#161 builds them
 * (FLOW-ONB-02 §7.2):
 *
 *   start    POST /users/identity-confirmation → { id, status, expiresAt, hostedPageUrl }
 *   complete POST /users/identity-confirmation/complete { responseCode } → { id, status, verifiedName? }
 *   status   GET  /users/identity-confirmation/status → { identityConfirmed, verifiedName?, latest }
 *   cancel   POST /users/identity-confirmation/:id/cancel
 *
 * The hosted page returns to the platform's IDENTITY_RETURN_URI, which must be
 * Studio's /profile/confirm-identity/return. Mock data is used
 * while NEXT_PUBLIC_IDENTITY_CONFIRMATION_MOCK is 'true' (see
 * src/features/identity/mockIdentityConfirmation.ts). Errors are thrown as the
 * API helpers raise them: `statusCode`, and the platform's code in `errorCode`
 * (e.g. IDENTITY_TOO_MANY_REQUESTS).
 *
 * Each call is tied to this sign-in: #161 refuses another session's request.
 */

/**
 * Creates the NDI request, as Bhutan NDI Studio, and answers the hosted page to
 * send the browser to. The platform sets where the hosted page returns
 * (`/profile/confirm-identity/return`), so nothing here can change it.
 */
export const startIdentityConfirmation =
  async (): Promise<IdentityConfirmationStart> => {
    if (isIdentityConfirmationMocked) {
      return mockStartIdentityConfirmation()
    }
    const response = await axiosPost({
      url: apiRoutes.users.identityConfirmation,
      payload: {},
      config: getHeaderConfigs(),
    })
    return response.data?.data as IdentityConfirmationStart
  }

/**
 * Back from the hosted page with a `response_code`: the platform exchanges it,
 * checks the answer and, if it is a citizen's, anchors the account. Every
 * outcome is a 200 with its `status`; CHECKING means call again, with the same
 * code (idempotent). The platform finds the request from the code, so `id` is
 * for the mock only.
 */
export const completeIdentityConfirmation = async (
  id: string,
  responseCode: string,
  mockScenario?: string,
): Promise<IdentityConfirmationResult> => {
  if (isIdentityConfirmationMocked) {
    return mockCompleteIdentityConfirmation(id, mockScenario)
  }
  const response = await axiosPost({
    url: `${apiRoutes.users.identityConfirmation}/complete`,
    payload: { responseCode },
    config: getHeaderConfigs(),
  })
  return response.data?.data as IdentityConfirmationResult
}

/** How request `id` stands (see resultFromStatusView). Never consumes or changes it. */
export const getIdentityConfirmation = async (
  id: string,
  mockScenario?: string,
): Promise<IdentityConfirmationResult> => {
  if (isIdentityConfirmationMocked) {
    return mockGetIdentityConfirmation(id, mockScenario)
  }
  const response = await axiosGet({
    url: `${apiRoutes.users.identityConfirmation}/status`,
    config: getHeaderConfigs(),
  })
  return resultFromStatusView(
    id,
    response.data?.data as IdentityConfirmationStatusView | undefined,
  )
}

/** Ends an unanswered request, so the QR code still open elsewhere can't be answered later. */
export const cancelIdentityConfirmation = async (
  id: string,
): Promise<IdentityConfirmationResult> => {
  if (isIdentityConfirmationMocked) {
    return mockCancelIdentityConfirmation(id)
  }
  const response = await axiosPost({
    url: `${apiRoutes.users.identityConfirmation}/${encodeURIComponent(id)}/cancel`,
    payload: {},
    config: getHeaderConfigs(),
  })
  return response.data?.data as IdentityConfirmationResult
}
