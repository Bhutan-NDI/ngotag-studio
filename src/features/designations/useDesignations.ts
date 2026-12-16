'use client'

import {
  type Designation,
  type DesignationProblem,
} from './designationContract'
import { getDesignation, listDesignations } from './designationApi'
import { useCallback, useEffect, useState } from 'react'

export interface Loaded<T> {
  data: T | null
  loading: boolean
  problem: DesignationProblem | null
  /** Read it again, after something has changed it. */
  reload: () => void
  /** Use what a change returned, without another read. */
  set: (next: T) => void
}

/** One designation. NOT_FOUND is a result, not a failure of the screen. */
export function useDesignation(id: string): Loaded<Designation> {
  const [data, setData] = useState<Designation | null>(null)
  const [loading, setLoading] = useState(true)
  const [problem, setProblem] = useState<DesignationProblem | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void getDesignation(id).then((result) => {
      if (cancelled) {
        return
      }
      setLoading(false)
      if (result.ok) {
        setData(result.value)
        setProblem(null)
      } else {
        setData(null)
        setProblem(result.problem)
      }
    })
    return () => {
      cancelled = true
    }
  }, [id, tick])

  const reload = useCallback(() => setTick((n) => n + 1), [])
  return { data, loading, problem, reload, set: setData }
}

/** Every designation, newest proposal first. */
export function useDesignationList(): Loaded<Designation[]> {
  const [data, setData] = useState<Designation[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [problem, setProblem] = useState<DesignationProblem | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void listDesignations().then((result) => {
      if (cancelled) {
        return
      }
      setLoading(false)
      if (result.ok) {
        setData(result.value)
        setProblem(null)
      } else {
        setProblem(result.problem)
      }
    })
    return () => {
      cancelled = true
    }
  }, [tick])

  const reload = useCallback(() => setTick((n) => n + 1), [])
  return { data, loading, problem, reload, set: setData }
}
