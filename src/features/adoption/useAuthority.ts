'use client'

import {
  type AdoptionProblem,
  type AuthorityConsole,
  type AuthorityRole,
  authorityRole,
  classifyAdoptionFailure,
  createLatestRequest,
} from './adoptionContract'
import { useCallback, useEffect, useRef, useState } from 'react'

import { readAuthorityConsole } from './adoptionApi'
import { selectSelectedOrgRoles } from '@/lib/orgSlice'
import { useAppSelector } from '@/lib/hooks'

/** The selected organisation, and who the signed-in person is in it. */
export function useAuthorityAccess(): { orgId: string; role: AuthorityRole } {
  const orgId = useAppSelector((s) => s.organization.orgId)
  const roles = useAppSelector(selectSelectedOrgRoles)
  const isPlatformAdmin = useAppSelector((s) => s.organization.isPlatformAdmin)
  return { orgId, role: authorityRole(roles, isPlatformAdmin) }
}

export type ConsoleState =
  | { kind: 'loading' }
  | { kind: 'ready'; console: AuthorityConsole }
  /** No designation: the platform has no console for this organisation. */
  | { kind: 'unavailable' }
  /** Couldn't reach it: keep the last console, marked stale. */
  | {
      kind: 'error'
      problem: AdoptionProblem
      console: AuthorityConsole | null
    }

/**
 * SCR-ADO-03's data, which SCR-ADO-04 reads too, with a reload. Switching
 * organisation goes back to loading at once, and an answer for an earlier
 * read (or the previous organisation) is dropped.
 */
export function useAuthorityConsole(): {
  state: ConsoleState
  reload: () => void
} {
  const token = useAppSelector((s) => s.auth.token)
  const orgId = useAppSelector((s) => s.organization.orgId)
  const [state, setState] = useState<ConsoleState>({ kind: 'loading' })
  const latest = useRef(createLatestRequest()).current

  useEffect(() => {
    latest.invalidate()
    setState({ kind: 'loading' })
  }, [orgId, latest])

  const load = useCallback(async (): Promise<void> => {
    const request = latest.begin()
    const result = await readAuthorityConsole(orgId)
    if (!latest.isCurrent(request)) {
      return
    }
    if (result.ok) {
      setState({ kind: 'ready', console: result.value })
      return
    }
    const problem = classifyAdoptionFailure(result.failure)
    if (problem === 'NOT_FOUND') {
      setState({ kind: 'unavailable' })
      return
    }
    setState((previous) => ({
      kind: 'error',
      problem,
      console:
        previous.kind === 'ready' || previous.kind === 'error'
          ? previous.console
          : null,
    }))
  }, [orgId, latest])

  useEffect(() => {
    if (token && orgId) {
      void load()
    }
  }, [token, orgId, load])

  return { state, reload: () => void load() }
}

/** Dates as the console and its confirmations show them: 18 Nov 2026. */
export const formatAdoptionDate = (iso: string | null): string => {
  if (!iso) {
    return '—'
  }
  const date = new Date(iso)
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
}

/** Routes for the four screens. */
export const AUTHORITY_ROUTE = '/authority'
export const STOP_ROUTE = '/authority/stop'
/** The stop screen with "Pause NDI's access" already chosen. */
export const PAUSE_NDI_ROUTE = `${STOP_ROUTE}?option=pause`
export const reviewRoute = (entityType: string): string =>
  `/authority/${encodeURIComponent(entityType)}/review`
export const adoptRoute = (entityType: string): string =>
  `/authority/${encodeURIComponent(entityType)}/adopt`
