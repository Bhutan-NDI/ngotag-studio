'use client'

/**
 * The authority's designations, for SCR-DSG-03 and SCR-DSG-05. They come from
 * the platform, for the selected organisation. Only an address that names a
 * sample organisation (`?org=`, as the administrator's sample screens link to)
 * is answered from the sample data; that half goes with `designationMock.ts`.
 */

import type {
  Designation,
  DesignationProblem,
  DesignationResult,
} from './designationContract'
import {
  acceptAuthorityDesignation,
  declineAuthorityDesignation,
  listAuthorityDesignations,
  readAuthorityDesignation,
} from './authorityDesignationApi'
import {
  acceptDesignation,
  declineDesignation,
  getDesignation,
  listDesignations,
} from './designationApi'
import { useCallback, useEffect, useState } from 'react'

import type { Loaded } from './useDesignations'
import { useAppSelector } from '@/lib/hooks'
import { useMockPreview } from './MockPreview'

/** Reads when `ready`, and again whenever `read` changes; a late answer is dropped. */
function useRead<T>(
  read: () => Promise<DesignationResult<T>>,
  ready: boolean,
): Loaded<T> {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [problem, setProblem] = useState<DesignationProblem | null>(null)
  const [tick, setTick] = useState(0)

  // Another organisation or designation: never show the last one's.
  useEffect(() => {
    setData(null)
    setProblem(null)
  }, [read])

  useEffect(() => {
    if (!ready) {
      return undefined
    }
    let cancelled = false
    setLoading(true)
    void read().then((result) => {
      if (cancelled) {
        return
      }
      setLoading(false)
      setProblem(result.ok ? null : result.problem)
      if (result.ok) {
        setData(result.value)
      }
    })
    return () => {
      cancelled = true
    }
  }, [read, ready, tick])

  const reload = useCallback(() => setTick((n) => n + 1), [])
  return { data, loading, problem, reload, set: setData }
}

function useSource(): {
  sample: boolean
  sampleOrgId: string
  orgId: string
  ready: boolean
} {
  const { sample, organisationId } = useMockPreview()
  const token = useAppSelector((s) => s.auth.token)
  const orgId = useAppSelector((s) => s.organization.orgId)
  return {
    sample,
    sampleOrgId: organisationId,
    orgId,
    ready: sample || Boolean(token && orgId),
  }
}

export function useAuthorityDesignation(id: string): Loaded<Designation> {
  const { sample, orgId, ready } = useSource()
  const read = useCallback(
    () => (sample ? getDesignation(id) : readAuthorityDesignation(orgId, id)),
    [sample, orgId, id],
  )
  return useRead(read, ready)
}

export function useAuthorityDesignationList(): Loaded<Designation[]> {
  const { sample, sampleOrgId, orgId, ready } = useSource()
  const read = useCallback(async (): Promise<
    DesignationResult<Designation[]>
  > => {
    if (!sample) {
      return listAuthorityDesignations(orgId)
    }
    const all = await listDesignations()
    return all.ok
      ? {
          ok: true,
          value: all.value.filter((d) => d.organisation.id === sampleOrgId),
        }
      : all
  }, [sample, sampleOrgId, orgId])
  return useRead(read, ready)
}

/** Accept and decline, against the same source the designation was read from. */
export function useAuthorityDecisions(): {
  accept: (id: string) => Promise<DesignationResult<Designation>>
  decline: (
    id: string,
    reason: string,
  ) => Promise<DesignationResult<Designation>>
} {
  const { sample, orgId } = useSource()
  if (sample) {
    return { accept: acceptDesignation, decline: declineDesignation }
  }
  return {
    accept: (id) => acceptAuthorityDesignation(orgId, id),
    decline: (id, reason) => declineAuthorityDesignation(orgId, id, reason),
  }
}
