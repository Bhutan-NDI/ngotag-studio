'use client'

import { useEffect, useState } from 'react'

import { DESIGNATIONS_ENABLED } from './designationsFlag'
import { isShownToAuthority } from './designationContract'
import { listAuthorityDesignations } from './authorityDesignationApi'
import { useAppSelector } from '@/lib/hooks'

/**
 * Whether the selected organisation has a designation to see at /authority,
 * for the sidebar: like the prototype, the link is only there for an
 * authority. False until the platform says so, and when it refuses or can't
 * be reached. Asked once per organisation and page load, and never while the
 * designation screens are switched off.
 */
export function useHasDesignation(): boolean {
  const token = useAppSelector((s) => s.auth.token)
  const orgId = useAppSelector((s) => s.organization.orgId)
  // The organisation the answer was for, so a switch never shows the last one's.
  const [designatedOrgId, setDesignatedOrgId] = useState<string | null>(null)

  useEffect(() => {
    if (!DESIGNATIONS_ENABLED || !token || !orgId) {
      return undefined
    }
    let cancelled = false
    void listAuthorityDesignations(orgId).then((result) => {
      if (!cancelled) {
        const found = result.ok && result.value.some(isShownToAuthority)
        setDesignatedOrgId(found ? orgId : null)
      }
    })
    return () => {
      cancelled = true
    }
  }, [token, orgId])

  return Boolean(orgId) && designatedOrgId === orgId
}
