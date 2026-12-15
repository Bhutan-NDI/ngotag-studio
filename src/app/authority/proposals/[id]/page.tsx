import React, { Suspense } from 'react'

import { Metadata } from 'next'
import { ProposalView } from '@/features/designations/ProposalView'
import { requireDesignations } from '@/features/designations/designationsFlag'

export const metadata: Metadata = {
  title: 'What is being proposed',
  description: 'Read what NDI is asking of your organisation, then decide.',
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<React.JSX.Element> {
  // Gated here, not by a layout: the rest of /authority is the adoption screens.
  requireDesignations()
  const { id } = await params
  return (
    <Suspense fallback={null}>
      <ProposalView id={id} />
    </Suspense>
  )
}
