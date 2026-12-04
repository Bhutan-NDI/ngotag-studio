import { ApprovalsView } from '@/features/platformInvitations/ApprovalsView'
import { Metadata } from 'next'
import { PlatformAdminGate } from '@/features/platformInvitations/PlatformAdminGate'
import React from 'react'

export const metadata: Metadata = {
  title: 'Approvals',
  description:
    'Agency and administrator invitations awaiting a second administrator.',
}

export default function Page(): React.JSX.Element {
  return (
    <PlatformAdminGate>
      <ApprovalsView />
    </PlatformAdminGate>
  )
}
