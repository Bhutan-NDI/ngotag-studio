import { CheckEmailView } from '@/features/signup/CheckEmailView'
import { Metadata } from 'next'
import React from 'react'

export const metadata: Metadata = {
  title: 'Check your email',
  description: 'Open the link we sent to carry on creating your account.',
}

export default function Page(): React.JSX.Element {
  return <CheckEmailView />
}
