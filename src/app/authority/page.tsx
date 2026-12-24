import React, { Suspense } from 'react'

import { AuthorityConsoleView } from '@/features/adoption/AuthorityConsoleView'
import { DESIGNATIONS_ENABLED } from '@/features/designations/designationsFlag'
import { DesignationAuthoritySection } from '@/features/designations/DesignationAuthoritySection'
import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Your authority',
  description: 'Everything people are asked in your organisation’s name.',
}

export default function Page(): React.JSX.Element {
  return (
    <div className="flex flex-col gap-6">
      <AuthorityConsoleView designationShown={DESIGNATIONS_ENABLED} />
      {/* The designation region (SCR-DSG-05), behind its flag. */}
      {DESIGNATIONS_ENABLED ? (
        <Suspense fallback={null}>
          <DesignationAuthoritySection />
        </Suspense>
      ) : null}
    </div>
  )
}
