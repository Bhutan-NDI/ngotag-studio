import React, { Suspense } from 'react'

import { AuthorityConsoleView } from '@/features/designations/AuthorityConsoleView'
import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Your authority',
  description: 'What you are designated for, and what NDI can do in your name.',
}

export default function Page(): React.JSX.Element {
  return (
    <Suspense fallback={null}>
      <AuthorityConsoleView />
    </Suspense>
  )
}
