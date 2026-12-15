import React, { Suspense } from 'react'

import { AuthorityConsoleView } from '@/features/designations/AuthorityConsoleView'
import { Metadata } from 'next'
import { requireDesignations } from '@/features/designations/designationsFlag'

export const metadata: Metadata = {
  title: 'Your authority',
  description: 'What you are designated for, and what NDI can do in your name.',
}

export default function Page(): React.JSX.Element {
  // Until the adoption console (#61) owns this page and this view becomes a
  // section of it, the designation console is gated on its own.
  requireDesignations()
  return (
    <Suspense fallback={null}>
      <AuthorityConsoleView />
    </Suspense>
  )
}
