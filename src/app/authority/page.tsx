import React, { Suspense } from 'react'

import { AuthorityConsoleView } from '@/features/adoption/AuthorityConsoleView'
import { DesignationAuthoritySection } from '@/features/designations/DesignationAuthoritySection'
import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Your authority',
  description: 'Everything people are asked in your organisation’s name.',
}

export default function Page(): React.JSX.Element {
  return (
    <div className="flex flex-col gap-6">
      <AuthorityConsoleView designationShown />
      {/* The designation region (SCR-DSG-05). */}
      <Suspense fallback={null}>
        <DesignationAuthoritySection />
      </Suspense>
    </div>
  )
}
