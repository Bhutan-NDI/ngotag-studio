import { Metadata } from 'next'
import { PlatformAdminGate } from '@/features/platformInvitations/PlatformAdminGate'
import { ProposeDesignationView } from '@/features/designations/ProposeDesignationView'
import React from 'react'

export const metadata: Metadata = {
  title: 'Propose a designation',
  description:
    'Name an organisation and what it will be able to confirm on the platform.',
}

export default function Page(): React.JSX.Element {
  return (
    <PlatformAdminGate>
      <ProposeDesignationView />
    </PlatformAdminGate>
  )
}
