import { InvitationAcceptedView } from '@/features/platformInvitations/InvitationAcceptedView'
import { Metadata } from 'next'
import React from 'react'

export const metadata: Metadata = {
  title: 'Invitation accepted',
  description: 'What to do next.',
}

export default function Page(): React.JSX.Element {
  return <InvitationAcceptedView />
}
