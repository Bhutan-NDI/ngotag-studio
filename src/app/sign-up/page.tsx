import { Metadata } from 'next'
import React from 'react'
import SignUpViewPage from '@/features/components/SignUpViewPage'

export const metadata: Metadata = {
  // The emailed link carries a single-use token: send no Referer from here.
  referrer: 'no-referrer',
  title: 'Create your account',
  description:
    'Create an account with the email address you will sign in with.',
}

export default function Page(): React.JSX.Element {
  return <SignUpViewPage />
}
