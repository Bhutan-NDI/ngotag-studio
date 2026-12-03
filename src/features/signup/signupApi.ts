import {
  type ApiFailure,
  REQUEST_SET_PASSWORD_LINK_ROUTE,
  SET_PASSWORD_TOKEN_REQUEST_FIELD,
  readSetPasswordToken,
  toApiFailure,
} from './signupContract'
import { axiosPublicUserGet, axiosPublicUserPost } from '@/services/apiRequests'

import { apiRoutes } from '@/config/apiRoutes'
import { getHeaderConfigs } from '@/config/GetHeaderConfigs'

/**
 * The sign-up calls the Flow 1 screens make. Unlike the wrappers in
 * src/app/api/Auth.ts, which flatten every failure to a message string, these
 * keep the HTTP status and the platform's error code — SCR-ONB-03 and
 * SCR-ONB-04 must tell an expired link from an unknown one, and offline from
 * both (UX-EW-01 §3.2).
 */

export type ApiResult<T> =
  | { ok: true; value: T }
  | { ok: false; failure: ApiFailure }

/**
 * A 2xx whose body still reports a failure in its own `statusCode`. The old
 * sign-up code checked that field as well as the HTTP status, so a body that
 * says 4xx/5xx must not be taken as success.
 */
function reportedFailure(body: unknown): ApiFailure | null {
  const { statusCode, message } = (body ?? {}) as {
    statusCode?: unknown
    message?: unknown
  }
  if (
    typeof statusCode !== 'number' ||
    (statusCode >= 200 && statusCode < 300)
  ) {
    return null
  }
  return {
    kind: 'http',
    statusCode,
    codes: [],
    message: typeof message === 'string' ? message : undefined,
  }
}

/** What GET /users/:email reports about an address (SCR-ONB-01). */
export interface AddressStatus {
  isEmailVerified: boolean
  isRegistrationCompleted: boolean
  userId?: string
  /** The platform's own message, shown for ONB-01/E1 in the first release. */
  message?: string
}

/** GET /users/:email — is this address already known? */
export async function checkAddress(
  email: string,
): Promise<ApiResult<AddressStatus>> {
  try {
    const response = await axiosPublicUserGet({
      url: `${apiRoutes.users.checkUser}${encodeURIComponent(email)}`,
      config: getHeaderConfigs(),
    })
    const reported = reportedFailure(response.data)
    if (reported) {
      return { ok: false, failure: reported }
    }
    const data = response.data?.data ?? {}
    return {
      ok: true,
      value: {
        isEmailVerified: Boolean(data.isEmailVerified),
        isRegistrationCompleted: Boolean(data.isRegistrationCompleted),
        userId: data.userId,
        message: data.message,
      },
    }
  } catch (error) {
    return { ok: false, failure: toApiFailure(error) }
  }
}

export interface SendVerificationInput {
  email: string
  clientAlias: string | undefined
  redirectTo?: string
  invitationId?: string
}

/**
 * POST /auth/verification-mail — send the verification link (FLOW-ONB-01
 * steps 1–3). `redirectTo` and `invitationId` are baked into the emailed
 * link so the marketplace and invitation round-trips survive it. With an
 * `invitationId` the platform emails a set-password link to the invited
 * address (`setPasswordLinkSent: true`) rather than a verification link.
 */
export async function sendVerificationEmail(
  input: SendVerificationInput,
): Promise<
  ApiResult<{ isEmailVerified: boolean; setPasswordLinkSent: boolean }>
> {
  const payload: Record<string, unknown> = {
    email: input.email,
    clientAlias: input.clientAlias,
  }
  if (input.redirectTo) {
    payload.redirectTo = input.redirectTo
  }
  if (input.invitationId) {
    payload.invitationId = input.invitationId
  }
  try {
    const response = await axiosPublicUserPost({
      url: `${apiRoutes.auth.sendMail}?clientAlias=${encodeURIComponent(input.clientAlias ?? '')}`,
      payload,
      config: getHeaderConfigs(),
    })
    return {
      ok: true,
      value: {
        isEmailVerified: Boolean(response.data?.data?.isEmailVerified),
        // An invitation sends a set-password link instead of marking the
        // address verified; the caller never receives the token.
        setPasswordLinkSent: Boolean(response.data?.data?.setPasswordLinkSent),
      },
    }
  } catch (error) {
    return { ok: false, failure: toApiFailure(error) }
  }
}

/** GET /auth/verify — open the verification link (FLOW-ONB-01 steps 4–5). */
export async function verifyEmailLink(params: {
  verificationCode: string
  email: string
}): Promise<ApiResult<{ setPasswordToken: string | null }>> {
  const query = new URLSearchParams({
    verificationCode: params.verificationCode,
    email: params.email,
  })
  try {
    const response = await axiosPublicUserGet({
      url: `${apiRoutes.auth.verifyEmail}?${query.toString()}`,
      config: getHeaderConfigs(),
    })
    const reported = reportedFailure(response.data)
    if (reported) {
      return { ok: false, failure: reported }
    }
    return {
      ok: true,
      value: { setPasswordToken: readSetPasswordToken(response.data) },
    }
  } catch (error) {
    return { ok: false, failure: toApiFailure(error) }
  }
}

export interface CreateAccountInput {
  email: string | null
  /** Already passed through passwordValueEncryption. */
  encryptedPassword: string
  firstName: string
  lastName: string
  /** Null only until the platform issues set-password tokens. */
  setPasswordToken: string | null
}

/** POST /auth/signup — create the account (FLOW-ONB-01 step 7). */
export async function createAccount(
  input: CreateAccountInput,
): Promise<ApiResult<{ message?: string }>> {
  const payload: Record<string, unknown> = {
    password: input.encryptedPassword,
    isPasskey: false,
    firstName: input.firstName,
    lastName: input.lastName,
  }
  if (input.email) {
    payload.email = input.email
  }
  if (input.setPasswordToken) {
    payload[SET_PASSWORD_TOKEN_REQUEST_FIELD] = input.setPasswordToken
  }
  try {
    const response = await axiosPublicUserPost({
      url: apiRoutes.auth.addDetails,
      payload,
      config: getHeaderConfigs(),
    })
    const reported = reportedFailure(response.data)
    if (reported) {
      return { ok: false, failure: reported }
    }
    return { ok: true, value: { message: response.data?.message } }
  } catch (error) {
    return { ok: false, failure: toApiFailure(error) }
  }
}

/**
 * Request a new set-password link (FLOW-ONB-01 §7.2, ONB-01/E9). Takes the
 * expired or used token, never an email address, so it cannot be used to
 * probe which addresses are mid-sign-up.
 */
export async function requestSetPasswordLink(
  setPasswordToken: string,
): Promise<ApiResult<null>> {
  try {
    await axiosPublicUserPost({
      url: REQUEST_SET_PASSWORD_LINK_ROUTE,
      payload: { [SET_PASSWORD_TOKEN_REQUEST_FIELD]: setPasswordToken },
      config: getHeaderConfigs(),
    })
    return { ok: true, value: null }
  } catch (error) {
    return { ok: false, failure: toApiFailure(error) }
  }
}
