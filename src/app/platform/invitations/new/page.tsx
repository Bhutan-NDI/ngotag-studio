import { InviteFormView } from '@/features/platformInvitations/InviteFormView'
import { Metadata } from 'next'
import { PlatformAdminGate } from '@/features/platformInvitations/PlatformAdminGate'
import React from 'react'

export const metadata: Metadata = {
  title: 'Bring an organisation onto the platform',
  description: 'Invite an agency official to register their organisation.',
}

export default function Page(): React.JSX.Element {
  return (
    <PlatformAdminGate>
      <InviteFormView kind="ORGANISATION" />
    </PlatformAdminGate>
  )
}
