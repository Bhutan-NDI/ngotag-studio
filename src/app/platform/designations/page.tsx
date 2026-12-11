import { DesignationsListView } from '@/features/designations/DesignationsListView'
import { Metadata } from 'next'
import { PlatformAdminGate } from '@/features/platformInvitations/PlatformAdminGate'
import React from 'react'

export const metadata: Metadata = {
  title: 'Designations',
  description:
    'Organisations proposed to act as the foundational issuer, and where each stands.',
}

export default function Page(): React.JSX.Element {
  return (
    <PlatformAdminGate>
      <DesignationsListView />
    </PlatformAdminGate>
  )
}
