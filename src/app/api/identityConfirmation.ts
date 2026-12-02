import {
  type IdentityConfirmationResult,
  type IdentityConfirmationStart,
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
 * "Confirm your identity" calls (FLOW-ONB-02 §7.2, ngotag-platform#161), and
 * mock data while NEXT_PUBLIC_IDENTITY_CONFIRMATION_MOCK is 'true' (see
 * src/features/identity/mockIdentityConfirmation.ts). Errors are thrown as the
 * API helpers raise them: `statusCode`, and the platform's code in `errorCode`
 * (e.g. IDENTITY_TOO_MANY_REQUESTS).
 *
 * Each call is tied to this sign-in: #161 refuses another session's request.
 */

const requestUrl = (id: string, suffix = ''): string =>
  `${apiRoutes.users.identityConfirmation}/${encodeURIComponent(id)}${suffix}`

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
 * checks the answer and, if it is a citizen's, anchors the account.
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
    url: requestUrl(id, '/complete'),
    payload: { responseCode },
    config: getHeaderConfigs(),
  })
  return response.data?.data as IdentityConfirmationResult
}

/** Where a confirmation stands. Never consumes or changes it. */
export const getIdentityConfirmation = async (
  id: string,
  mockScenario?: string,
): Promise<IdentityConfirmationResult> => {
  if (isIdentityConfirmationMocked) {
    return mockGetIdentityConfirmation(id, mockScenario)
  }
  const response = await axiosGet({
    url: requestUrl(id),
    config: getHeaderConfigs(),
  })
  return response.data?.data as IdentityConfirmationResult
}

/** Ends an unanswered request, so the QR code still open elsewhere can't be answered later. */
export const cancelIdentityConfirmation = async (
  id: string,
): Promise<IdentityConfirmationResult> => {
  if (isIdentityConfirmationMocked) {
    return mockCancelIdentityConfirmation(id)
  }
  const response = await axiosPost({
    url: requestUrl(id, '/cancel'),
    payload: {},
    config: getHeaderConfigs(),
  })
  return response.data?.data as IdentityConfirmationResult
}
