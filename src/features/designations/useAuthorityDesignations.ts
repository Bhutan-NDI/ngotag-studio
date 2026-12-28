'use client'

/**
 * The authority's designations, for SCR-DSG-03 and SCR-DSG-05. They come from
 * the platform, for the selected organisation. Only an address that names a
 * sample organisation (`?org=`, as the administrator's sample screens link to)
 * is answered from the sample data; that half goes with `designationMock.ts`.
 */

import type { Designation, DesignationResult } from './designationContract'
import { type Loaded, useRead } from './useDesignations'
import {
  acceptAuthorityDesignation,
  declineAuthorityDesignation,
  listAuthorityDesignations,
  readAuthorityDesignation,
  removeNdiAccess,
  restoreNdiAccess,
} from './authorityDesignationApi'
import {
  acceptDesignation,
  declineDesignation,
  getDesignation,
  listDesignations,
  removeNdiAccessSample,
  restoreNdiAccessSample,
} from './designationApi'

import { useAppSelector } from '@/lib/hooks'
import { useCallback } from 'react'
import { useMockPreview } from './MockPreview'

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

/** What the authority can do, against the same source the designation was read from. */
export function useAuthorityDecisions(): {
  accept: (id: string) => Promise<DesignationResult<Designation>>
  decline: (
    id: string,
    reason: string,
  ) => Promise<DesignationResult<Designation>>
  removeNdiAccess: (id: string) => Promise<DesignationResult<Designation>>
  restoreNdiAccess: (id: string) => Promise<DesignationResult<Designation>>
} {
  const { sample, orgId } = useSource()
  if (sample) {
    return {
      accept: acceptDesignation,
      decline: declineDesignation,
      removeNdiAccess: removeNdiAccessSample,
      restoreNdiAccess: restoreNdiAccessSample,
    }
  }
  return {
    accept: (id) => acceptAuthorityDesignation(orgId, id),
    decline: (id, reason) => declineAuthorityDesignation(orgId, id, reason),
    removeNdiAccess: (id) => removeNdiAccess(orgId, id),
    restoreNdiAccess: (id) => restoreNdiAccess(orgId, id),
  }
}
