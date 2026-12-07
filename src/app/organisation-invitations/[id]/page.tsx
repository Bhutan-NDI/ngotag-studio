import { Metadata } from 'next'
import React from 'react'
import { ReviewInvitationView } from '@/features/platformInvitations/ReviewInvitationView'

export const metadata: Metadata = {
  title: 'Your invitation',
  description: 'See who invited you, and to what, before you accept.',
}

export default function Page(): React.JSX.Element {
  return <ReviewInvitationView />
}
