import { Metadata } from 'next'
import React from 'react'
import { SetPasswordView } from '@/features/signup/SetPasswordView'

export const metadata: Metadata = {
  title: 'Set your password',
  description: 'Choose a password to finish creating your account.',
}

export default function Page(): React.JSX.Element {
  return <SetPasswordView />
}
