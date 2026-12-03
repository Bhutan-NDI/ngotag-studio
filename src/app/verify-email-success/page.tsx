import { Metadata } from 'next'
import React from 'react'
import VerifyEmailPage from '@/features/components/VerifyEmail'

export const metadata: Metadata = {
  // The URL carries the verification code that mints the set-password token:
  // send no Referer from here.
  referrer: 'no-referrer',
}

const page = (): React.JSX.Element => (
  <div>
    <VerifyEmailPage />
  </div>
)

export default page
