import {
  type ApiFailure,
  classifySignUpFailure,
  classifyVerifyFailure,
  readSetPasswordToken,
  toApiFailure,
} from './signupContract'
import { describe, expect, it } from 'vitest'

const http = (statusCode: number, code?: string): ApiFailure => ({
  kind: 'http',
  statusCode,
  codes: code ? [code] : [],
})

describe('classifyVerifyFailure (SCR-ONB-03)', () => {
  it('reads a dropped connection as offline, with the link not used up', () => {
    expect(classifyVerifyFailure({ kind: 'network' })).toBe('offline')
  })

  it('reads a replayed link as used (ONB-01/E3)', () => {
    expect(classifyVerifyFailure(http(409))).toBe('used')
    expect(classifyVerifyFailure(http(400, 'VERIFICATION_LINK_USED'))).toBe(
      'used',
    )
  })

  it('reads anything else as not valid, never naming why', () => {
    expect(classifyVerifyFailure(http(400))).toBe('invalid')
    expect(classifyVerifyFailure(http(404))).toBe('invalid')
  })
})

describe('classifySignUpFailure (SCR-ONB-04)', () => {
  it('offers a new link for an expired or used token (ONB-01/E9)', () => {
    expect(classifySignUpFailure(http(400, 'SET_PASSWORD_TOKEN_EXPIRED'))).toBe(
      'tokenExpired',
    )
    expect(classifySignUpFailure(http(400, 'SET_PASSWORD_TOKEN_USED'))).toBe(
      'tokenExpired',
    )
  })

  it('sends a missing or unknown token back to the start (ONB-01/E9)', () => {
    expect(classifySignUpFailure(http(401, 'SET_PASSWORD_TOKEN_INVALID'))).toBe(
      'tokenInvalid',
    )
    expect(classifySignUpFailure(http(400, 'SET_PASSWORD_TOKEN_MISSING'))).toBe(
      'tokenInvalid',
    )
  })

  it('names a password refused by the platform (ONB-01/E8)', () => {
    expect(classifySignUpFailure(http(400, 'PASSWORD_POLICY'))).toBe(
      'passwordPolicy',
    )
  })

  it('treats a server failure as retryable (ONB-01/E5)', () => {
    expect(classifySignUpFailure(http(500))).toBe('unavailable')
    expect(classifySignUpFailure(http(503))).toBe('unavailable')
  })

  it('separates offline from other failures', () => {
    expect(classifySignUpFailure({ kind: 'network' })).toBe('offline')
    expect(classifySignUpFailure(http(409))).toBe('failed')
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
      errorCode: 'SET_PASSWORD_TOKEN_EXPIRED',
    })
    expect(toApiFailure(err)).toEqual({
      kind: 'http',
      statusCode: 400,
      codes: ['SET_PASSWORD_TOKEN_EXPIRED'],
      message: 'expired',
    })
  })

  it('keeps both the error and code fields, so either can match', () => {
    const err = Object.assign(new Error('x'), {
      statusCode: 400,
      errorCode: 'Bad Request',
      code: 'SET_PASSWORD_TOKEN_EXPIRED',
    })
    const failure = toApiFailure(err)
    expect(failure).toMatchObject({
      codes: ['Bad Request', 'SET_PASSWORD_TOKEN_EXPIRED'],
    })
    expect(classifySignUpFailure(failure)).toBe('tokenExpired')
  })
})
