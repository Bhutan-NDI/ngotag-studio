import {
  INVITATION_ERROR,
  classifyInvitationFailure,
  daysLeft,
  dedupeById,
  inviteeStateOf,
  isLastPage,
  readInvitationPage,
  readPlatformAccount,
} from './invitationContract'
import { describe, expect, it } from 'vitest'

import type { ApiFailure } from '@/features/signup/signupContract'

const http = (statusCode: number, ...codes: string[]): ApiFailure => ({
  kind: 'http',
  statusCode,
  codes,
})

describe('classifyInvitationFailure', () => {
  it('maps every platform code to its spec path', () => {
    for (const [key, code] of Object.entries(INVITATION_ERROR)) {
      expect(classifyInvitationFailure(http(400, code))).toBe(key)
    }
  })

  it('finds the code whichever body field carries it', () => {
    expect(
      classifyInvitationFailure(http(403, 'Forbidden', INVITATION_ERROR.E15)),
    ).toBe('E15')
  })

  it('separates offline, signed out and server failures', () => {
    expect(classifyInvitationFailure({ kind: 'network' })).toBe('offline')
    expect(classifyInvitationFailure(http(401))).toBe('signedOut')
    expect(classifyInvitationFailure(http(503))).toBe('unavailable')
    expect(classifyInvitationFailure(http(404))).toBe('NOT_FOUND')
    expect(classifyInvitationFailure(http(418))).toBe('unknown')
  })

  it('treats a missing failure as unknown, not a crash', () => {
    expect(classifyInvitationFailure(undefined)).toBe('unknown')
  })

  it('reads a malformed id (a bare 400 from the UUID check) as not found', () => {
    expect(
      classifyInvitationFailure({
        kind: 'http',
        statusCode: 400,
        codes: [],
        message: 'Validation failed (uuid is expected)',
      }),
    ).toBe('NOT_FOUND')
    expect(classifyInvitationFailure(http(400))).toBe('unknown')
  })
})

describe('dedupeById', () => {
  it('keeps the first of each id, in order', () => {
    expect(
      dedupeById([
        { id: 'a', n: 1 },
        { id: 'b', n: 2 },
        { id: 'a', n: 3 },
      ]),
    ).toEqual([
      { id: 'a', n: 1 },
      { id: 'b', n: 2 },
    ])
  })
})

describe('daysLeft', () => {
  const now = new Date('2026-12-01T10:00:00Z')

  it('rounds up part days', () => {
    expect(daysLeft('2026-12-02T09:00:00Z', now)).toBe(1)
    expect(daysLeft('2026-12-31T10:00:00Z', now)).toBe(30)
  })

  it('never goes below zero, and has no answer without a deadline', () => {
    expect(daysLeft('2026-11-01T00:00:00Z', now)).toBe(0)
    expect(daysLeft(null, now)).toBeNull()
    expect(daysLeft('not a date', now)).toBeNull()
  })
})

describe('inviteeStateOf', () => {
  it('opens only a pending invitation', () => {
    expect(inviteeStateOf('PENDING')).toBe('open')
    expect(inviteeStateOf('ACCEPTED')).toBe('accepted')
    expect(inviteeStateOf('DECLINED')).toBe('declined')
    expect(inviteeStateOf('EXPIRED')).toBe('expired')
    expect(inviteeStateOf('VOID')).toBe('void')
  })

  it('says only "no longer valid" for anything else', () => {
    expect(inviteeStateOf('REVOKED')).toBe('revoked')
    expect(inviteeStateOf('REJECTED')).toBe('revoked')
    expect(inviteeStateOf('PENDING_APPROVAL')).toBe('revoked')
  })
})

describe('readPlatformAccount (GET /users/profile, ngotag-platform #157)', () => {
  it('reads the root account as root, admin and confirmed', () => {
    expect(
      readPlatformAccount({
        id: 'root-1',
        isRootAccount: true,
        isPlatformAdmin: true,
        isIdentityConfirmed: true,
      }),
    ).toEqual({
      id: 'root-1',
      isRootAccount: true,
      isPlatformAdmin: true,
      isIdentityConfirmed: true,
    })
  })

  it('reads an unconfirmed admin as needing to confirm first', () => {
    expect(
      readPlatformAccount({
        id: 'a',
        isPlatformAdmin: true,
        isIdentityConfirmed: false,
      }).isIdentityConfirmed,
    ).toBe(false)
  })

  it('treats a profile without the flags as an ordinary account', () => {
    expect(readPlatformAccount({ id: 'u' })).toEqual({
      id: 'u',
      isRootAccount: false,
      isPlatformAdmin: false,
      isIdentityConfirmed: true,
    })
    expect(readPlatformAccount(null).id).toBeNull()
  })
})

describe('readInvitationPage', () => {
  it('reads the platform page: total, page and items', () => {
    const page = readInvitationPage({
      totalItems: 3,
      pageNumber: 2,
      pageSize: 2,
      items: [{ id: 'a' }],
    })
    expect(page.totalItems).toBe(3)
    expect(page.pageNumber).toBe(2)
    expect(page.pageSize).toBe(2)
    expect(page.items).toHaveLength(1)
  })

  it('still reads a bare array', () => {
    const page = readInvitationPage([{ id: 'a' }, { id: 'b' }])
    expect(page.totalItems).toBe(2)
    expect(page.items).toHaveLength(2)
  })

  it('treats a missing or odd answer as an empty page', () => {
    expect(readInvitationPage(undefined).items).toEqual([])
    expect(readInvitationPage({ items: 'x' }).totalItems).toBe(0)
  })
})

describe('isLastPage', () => {
  const items = (n: number): { id: string }[] =>
    Array.from({ length: n }, (_, i) => ({ id: String(i) }))

  it('stops once the platform total is in hand', () => {
    const page = readInvitationPage({ totalItems: 4, items: items(2) })
    expect(isLastPage(page, 2, 2)).toBe(false)
    expect(isLastPage(page, 4, 2)).toBe(true)
  })

  it('keeps going while pages come back full when there is no total', () => {
    const full = readInvitationPage({ items: items(100) })
    expect(isLastPage(full, 100, 100)).toBe(false)
    const short = readInvitationPage({ items: items(7) })
    expect(isLastPage(short, 107, 100)).toBe(true)
  })

  it('stops on an empty page and on a bare array', () => {
    expect(isLastPage(readInvitationPage({ items: [] }), 0, 100)).toBe(true)
    expect(isLastPage(readInvitationPage(items(100)), 100, 100)).toBe(true)
  })
})
