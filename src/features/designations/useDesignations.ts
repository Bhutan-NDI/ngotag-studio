'use client'

/**
 * The administrator's designations, from the platform, for the signed-in
 * account. Only an address that names a sample (`dsg-…`) is answered from the
 * sample data; that half goes with `designationMock.ts`.
 */

import {
  type AdminDecisions,
  listPlatformDesignations,
  platformDecisions,
  readPlatformDesignation,
} from './platformDesignationApi'
import type {
  Designation,
  DesignationProblem,
  DesignationResult,
} from './designationContract'
import {
  approveDesignation,
  askAboutDesignation,
  getDesignation,
  refuseDesignation,
  rerunActivation,
  withdrawDesignation,
} from './designationApi'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { isSampleId } from './platformDesignation'
import { usePlatformAccount } from '@/features/platformInvitations/usePlatformAccount'

export interface Loaded<T> {
  data: T | null
  loading: boolean
  problem: DesignationProblem | null
  /** Read it again, after something has changed it. */
  reload: () => void
  /** Use what a change returned, without another read. */
  set: (next: T) => void
}

/** Reads when `ready`, and again whenever `read` changes; a late answer is dropped. */
export function useRead<T>(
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

/** The account the names are read for ("You"), once it is known. */
function useViewer(): { viewerId: string | null; known: boolean } {
  const account = usePlatformAccount()
  return { viewerId: account?.id ?? null, known: account !== undefined }
}

/** One designation. NOT_FOUND is a result, not a failure of the screen. */
export function useDesignation(id: string): Loaded<Designation> {
  const { viewerId, known } = useViewer()
  const sample = isSampleId(id)
  const read = useCallback(
    () => (sample ? getDesignation(id) : readPlatformDesignation(id, viewerId)),
    [sample, id, viewerId],
  )
  return useRead(read, sample || known)
}

/** Every designation, newest proposal first. */
export function useDesignationList(): Loaded<Designation[]> {
  const { viewerId, known } = useViewer()
  const read = useCallback(() => listPlatformDesignations(viewerId), [viewerId])
  return useRead(read, known)
}

const SAMPLE_DECISIONS: AdminDecisions = {
  approve: approveDesignation,
  refuse: refuseDesignation,
  ask: askAboutDesignation,
  // No sample has a question for the viewer to answer.
  reply: getDesignation,
  withdraw: withdrawDesignation,
  activate: ({ id }) => rerunActivation(id),
}

/** What can be done to a designation, against the source it was read from. */
export function useAdminDecisions(id: string): AdminDecisions {
  const { viewerId } = useViewer()
  return useMemo(
    () => (isSampleId(id) ? SAMPLE_DECISIONS : platformDecisions(viewerId)),
    [id, viewerId],
  )
}
