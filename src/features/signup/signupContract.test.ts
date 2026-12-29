import {
  type ApiFailure,
  type VerifiedAddressStep,
  classifyNewLinkFailure,
  classifySignUpFailure,
  classifyVerifyFailure,
  nextStepForVerifiedAddress,
  readSetPasswordToken,
  toApiFailure,
} from './signupContract'
import { describe, expect, it } from 'vitest'

const http = (statusCode: number, message?: string): ApiFailure => ({
  kind: 'http',
  statusCode,
  codes: [],
  message,
})

const NOT_VALID = 'This link isn’t valid. Start again.'

describe('classifyVerifyFailure (SCR-ONB-03)', () => {
  it('reads a dropped connection as offline, with the link not used up', () => {
    expect(classifyVerifyFailure({ kind: 'network' })).toBe('offline')
  })

  it('reads a replayed link as used (ONB-01/E3)', () => {
    expect(classifyVerifyFailure(http(409, 'Email already verified'))).toBe(
      'used',
    )
  })

  it('reads a platform that is down or busy as offline, not as a bad link', () => {
    expect(classifyVerifyFailure(http(500))).toBe('offline')
    expect(classifyVerifyFailure(http(502))).toBe('offline')
    expect(classifyVerifyFailure(http(429))).toBe('offline')
  })

  it('reads anything else as not valid, never naming why', () => {
    expect(classifyVerifyFailure(http(400))).toBe('invalid')
    expect(classifyVerifyFailure(http(404))).toBe('invalid')
  })
})

describe('classifySignUpFailure (SCR-ONB-04)', () => {
  it('offers a new link for an expired token (410, ONB-01/E9)', () => {
    expect(
      classifySignUpFailure(
        http(410, 'This link has expired. Send me a new link.'),
      ),
    ).toBe('tokenExpired')
  })

  it('sends a missing, wrong or used token back to the start (400, ONB-01/E9)', () => {
    expect(classifySignUpFailure(http(400, NOT_VALID))).toBe('tokenInvalid')
    expect(classifySignUpFailure(http(400, "This link isn't valid."))).toBe(
      'tokenInvalid',
    )
  })

  it('does not mistake another 400 (a refused password) for a bad token', () => {
    expect(
      classifySignUpFailure(http(400, 'Password does not meet the policy')),
    ).toBe('failed')
    expect(classifySignUpFailure(http(400))).toBe('failed')
  })

  it('treats a server failure or a busy platform as retryable (ONB-01/E5)', () => {
    expect(classifySignUpFailure(http(500))).toBe('unavailable')
    expect(classifySignUpFailure(http(503))).toBe('unavailable')
    expect(classifySignUpFailure(http(429))).toBe('unavailable')
  })

  it('separates offline from other failures', () => {
    expect(classifySignUpFailure({ kind: 'network' })).toBe('offline')
    expect(classifySignUpFailure(http(409))).toBe('failed')
  })
})

describe('classifyNewLinkFailure', () => {
  it('says the token is no use when the platform does not know it (400)', () => {
    expect(classifyNewLinkFailure(http(400, NOT_VALID))).toBe('invalid')
  })

  it('lets the person try again for anything else', () => {
    expect(classifyNewLinkFailure(http(500))).toBe('retry')
    expect(classifyNewLinkFailure({ kind: 'network' })).toBe('retry')
  })
})

describe('readSetPasswordToken', () => {
  it('reads the token from the response data', () => {
    expect(readSetPasswordToken({ data: { setPasswordToken: 'abc' } })).toBe(
      'abc',
    )
  })

  it('returns null when the platform issues no token yet', () => {
    expect(readSetPasswordToken({ data: {} })).toBeNull()
    expect(readSetPasswordToken({ data: { setPasswordToken: '' } })).toBeNull()
    expect(readSetPasswordToken(null)).toBeNull()
    expect(readSetPasswordToken({ message: 'ok' })).toBeNull()
  })
})

describe('toApiFailure', () => {
  it('reads an error with no status as a network failure', () => {
    expect(toApiFailure(new Error('offline'))).toEqual({ kind: 'network' })
  })

  it('keeps the status and the platform error code', () => {
    const err = Object.assign(new Error('expired'), {
      statusCode: 400,
      errorCode: 'Gone',
    })
    expect(toApiFailure(err)).toEqual({
      kind: 'http',
      statusCode: 400,
      codes: ['Gone'],
      message: 'expired',
    })
  })

  it('keeps both the error and code fields, so either can match', () => {
    const err = Object.assign(new Error('x'), {
      statusCode: 400,
      errorCode: 'Bad Request',
      code: 'Gone',
    })
    const failure = toApiFailure(err)
    expect(failure).toMatchObject({
      codes: ['Bad Request', 'Gone'],
    })
  })
})

describe('nextStepForVerifiedAddress', () => {
  const sent = (setPasswordLinkSent: boolean): VerifiedAddressStep =>
    nextStepForVerifiedAddress({ ok: true, value: { setPasswordLinkSent } })
  const failed = (failure: ApiFailure): VerifiedAddressStep =>
    nextStepForVerifiedAddress({ ok: false, failure })

  it('points to the inbox when a set-password link is on its way', () => {
    expect(sent(true)).toBe('checkEmail')
  })

  it('points to the inbox when a link was sent a moment ago', () => {
    const message =
      'The verification link has already been sent to your email address'
    expect(failed(http(409, message))).toBe('checkEmail')
  })

  it('goes on to the password page with a platform that sends no such link', () => {
    expect(sent(false)).toBe('password')
    expect(failed(http(409, 'User already exists'))).toBe('password')
  })

  it('shows any other failure', () => {
    expect(failed({ kind: 'network' })).toBe('failed')
    expect(failed(http(403, 'Sign-up is by invitation'))).toBe('failed')
    expect(failed(http(500))).toBe('failed')
  })
})
