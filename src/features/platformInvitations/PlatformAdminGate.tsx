'use client'

import { EmptyState } from '@/components/bhutanndi/ui/EmptyState'
import Loader from '@/components/Loader'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import React from 'react'
import { invitationCopy } from '@/config/copy/invitations'
import { usePlatformAccount } from './usePlatformAccount'
import { useSyncPlatformAdmin } from '@/lib/useOrgRoleAccess'

/**
 * Platform-admin pages. The platform enforces the role on every call
 * (FLOW-ONB-02 P2); this only keeps the screens away from people who could
 * not use them, so nobody is offered an action and then refused it.
 *
 * The profile's isPlatformAdmin (ngotag-platform #157) also covers the root
 * account; the role check is the fallback for a platform without that flag.
 */
export function PlatformAdminGate({
  children,
}: {
  children: React.ReactNode
}): React.JSX.Element {
  const account = usePlatformAccount()
  const hasRole = useSyncPlatformAdmin()

  if (account?.isPlatformAdmin || hasRole === true) {
    return <>{children}</>
  }

  if (account === undefined || hasRole === null) {
    return (
      <div className="flex justify-center p-10">
        <Loader />
      </div>
    )
  }

  return (
    <div className="p-6">
      <Panel>
        <EmptyState
          icon="lock"
          title={invitationCopy.errors.notAllowed}
          message={invitationCopy.invite.notAllowed}
        />
      </Panel>
    </div>
  )
}
