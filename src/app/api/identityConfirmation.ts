import {
  type IdentityConfirmationCompleted,
  type IdentityConfirmationStart,
  type IdentityConfirmationStatus,
} from '@/features/identity/identityConfirmation'
import { axiosGet, axiosPost } from '@/services/apiRequests'
import {
  isIdentityConfirmationMocked,
  mockCancelIdentityConfirmation,
  mockCompleteIdentityConfirmation,
  mockGetIdentityConfirmationStatus,
  mockStartIdentityConfirmation,
} from '@/features/identity/mockIdentityConfirmation'

import { apiRoutes } from '@/config/apiRoutes'
import { getHeaderConfigs } from '@/config/GetHeaderConfigs'

/**
 * "Confirm your identity" calls (FLOW-ONB-02 v0.9 §7.2). The routes are the
 * proposal in src/features/identity/identityConfirmation.ts until the platform
 * endpoints exist, and mock data while NEXT_PUBLIC_IDENTITY_CONFIRMATION_MOCK
 * is 'true' (see src/features/identity/mockIdentityConfirmation.ts). Errors
 * are thrown as the API helpers raise them: `statusCode`, and the platform's
 * code in `errorCode` (e.g. IDENTITY_IN_USE_BY_ANOTHER_ACCOUNT).
 */

const base = apiRoutes.users.identityConfirmation

/** Creates the proof request as Bhutan NDI Studio; answers the hosted page to go to. */
export const startIdentityConfirmation = async (
  redirectUri: string,
): Promise<IdentityConfirmationStart> => {
  if (isIdentityConfirmationMocked) {
    return mockStartIdentityConfirmation(redirectUri)
  }
  const response = await axiosPost({
    url: base,
    payload: { redirectUri },
    config: getHeaderConfigs(),
  })
  return response.data?.data as IdentityConfirmationStart
}

/** Exchanges the single-use `response_code` in this session; the platform checks and anchors. */
export const completeIdentityConfirmation = async (
  responseCode: string,
): Promise<IdentityConfirmationCompleted> => {
  if (isIdentityConfirmationMocked) {
    return mockCompleteIdentityConfirmation(responseCode)
  }
  const response = await axiosPost({
    url: `${base}/complete`,
    payload: { responseCode },
    config: getHeaderConfigs(),
  })
  return (response.data?.data ?? {}) as IdentityConfirmationCompleted
}

/** Whether the person's latest confirmation completed, whatever the return said (DL-019). */
export const getIdentityConfirmationStatus =
  async (): Promise<IdentityConfirmationStatus> => {
    if (isIdentityConfirmationMocked) {
      return mockGetIdentityConfirmationStatus()
    }
    const response = await axiosGet({
      url: `${base}/status`,
      config: getHeaderConfigs(),
    })
    return response.data?.data as IdentityConfirmationStatus
  }

/** Ends the person's pending request, so it can no longer be answered. */
export const cancelIdentityConfirmation = async (): Promise<void> => {
  if (isIdentityConfirmationMocked) {
    return mockCancelIdentityConfirmation()
  }
  await axiosPost({
    url: `${base}/cancel`,
    payload: {},
    config: getHeaderConfigs(),
  })
}
