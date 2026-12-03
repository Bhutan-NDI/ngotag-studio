'use client'

import { type PlatformAccount, readPlatformAccount } from './invitationContract'
import { useEffect, useState } from 'react'

import type { AxiosResponse } from 'axios'
import { getUserProfile } from '@/app/api/Auth'
import { useAppSelector } from '@/lib/hooks'

const NO_TOKEN_WAIT_MS = 4000

// One lookup per token, shared by every component that asks at once.
let cached: { token: string; result: Promise<PlatformAccount | null> } | null =
  null

const lookUp = (token: string): Promise<PlatformAccount | null> => {
  if (cached?.token !== token) {
    const result = getUserProfile(token)
      .then((response) => {
        if (typeof response === 'string') {
          return null
        }
        const { data } = response as AxiosResponse
        return readPlatformAccount(data?.data)
      })
      .catch(() => null)
    cached = { token, result }
    // Only a confirmed account is kept. Someone who isn't confirmed yet goes
    // off to confirm and comes back, so the next screen must ask again; a
    // failed lookup is retried for the same reason.
    void result.then((found) => {
      if (cached?.result === result && !found?.isIdentityConfirmed) {
        cached = null
      }
    })
  }
  return cached.result
}

/** Forget the cached answer, e.g. after confirming one's identity. */
export const refreshPlatformAccount = (): void => {
  cached = null
}

/** null while loading, or when the profile couldn't be read. */
export function usePlatformAccount(): PlatformAccount | null | undefined {
  const token = useAppSelector((s) => s.auth.token)
  // undefined = still loading; null = couldn't be read.
  const [account, setAccount] = useState<PlatformAccount | null | undefined>(
    undefined,
  )

  useEffect(() => {
    if (!token) {
      // The token is filled in a moment after the page loads. If it still
      // hasn't come, nobody is signed in: report "couldn't be read" so the
      // screens stop waiting instead of showing a loader for good.
      const giveUp = setTimeout(() => setAccount(null), NO_TOKEN_WAIT_MS)
      return () => clearTimeout(giveUp)
    }
    // A token that arrives after the wait above starts a new lookup: back to
    // "loading", so the screens don't act on the earlier "couldn't be read".
    setAccount(undefined)
    let cancelled = false
    void lookUp(token).then((found) => {
      if (!cancelled) {
        setAccount(found)
      }
    })
    return () => {
      cancelled = true
    }
  }, [token])

  return account
}
