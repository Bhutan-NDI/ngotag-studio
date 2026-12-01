import { InviteFormView } from '@/features/platformInvitations/InviteFormView'
import { Metadata } from 'next'
import { PlatformAdminGate } from '@/features/platformInvitations/PlatformAdminGate'
import React from 'react'

export const metadata: Metadata = {
  title: 'Invite someone',
  description: 'Invite an agency official or a platform administrator.',
}

export default function Page(): React.JSX.Element {
  return (
    <PlatformAdminGate>
      <InviteFormView />
    </PlatformAdminGate>
  )
}
