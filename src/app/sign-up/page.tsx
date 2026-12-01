import { Metadata } from 'next'
import React from 'react'
import SignUpViewPage from '@/features/components/SignUpViewPage'

export const metadata: Metadata = {
  title: 'Create your account',
  description:
    'Create an account with the email address you will sign in with.',
}

export default function Page(): React.JSX.Element {
  return <SignUpViewPage />
}
