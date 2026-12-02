import {
  type IdentityConfirmationRequest,
  type IdentityConfirmationResult,
} from '@/features/identity/identityConfirmation'
import { axiosGet, axiosPost } from '@/services/apiRequests'
import {
  isIdentityConfirmationMocked,
  mockGetIdentityConfirmation,
  mockStartIdentityConfirmation,
} from '@/features/identity/mockIdentityConfirmation'

import { apiRoutes } from '@/config/apiRoutes'
import { getHeaderConfigs } from '@/config/GetHeaderConfigs'

/**
 * "Confirm your identity" calls. The routes are the proposal in
 * src/features/identity/identityConfirmation.ts until the platform endpoint
 * exists, and mock data while NEXT_PUBLIC_IDENTITY_CONFIRMATION_MOCK is not
 * 'false' (see src/features/identity/mockIdentityConfirmation.ts). Errors are
 * thrown as the API helpers raise them: `statusCode`, and the platform's code
 * in `errorCode` (e.g. IDENTITY_IN_USE_BY_ANOTHER_ACCOUNT).
 */

/** Sends the NDI proof request for this account; answers what the QR code and button open. */
export const startIdentityConfirmation =
  async (): Promise<IdentityConfirmationRequest> => {
    if (isIdentityConfirmationMocked) {
      return mockStartIdentityConfirmation()
    }
    const response = await axiosPost({
      url: apiRoutes.users.identityConfirmation,
      payload: {},
      config: getHeaderConfigs(),
    })
    return response.data?.data as IdentityConfirmationRequest
  }

/** Where a started confirmation stands. Never consumes or changes it. */
export const getIdentityConfirmation = async (
  requestId: string,
): Promise<IdentityConfirmationResult> => {
  if (isIdentityConfirmationMocked) {
    return mockGetIdentityConfirmation(requestId)
  }
  const response = await axiosGet({
    url: `${apiRoutes.users.identityConfirmation}/${encodeURIComponent(requestId)}`,
    config: getHeaderConfigs(),
  })
  return response.data?.data as IdentityConfirmationResult
}
