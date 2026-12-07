import { Metadata } from 'next'
import { PendingInvitationsView } from '@/features/platformInvitations/PendingInvitationsView'
import { PlatformAdminGate } from '@/features/platformInvitations/PlatformAdminGate'
import React from 'react'

export const metadata: Metadata = {
  title: 'Invitations',
  description: 'Agency and administrator invitations, and where each stands.',
}

export default function Page(): React.JSX.Element {
  return (
    <PlatformAdminGate>
      <PendingInvitationsView />
    </PlatformAdminGate>
  )
}
