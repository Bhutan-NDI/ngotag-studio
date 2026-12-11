import React, { Suspense } from 'react'

import { Metadata } from 'next'
import { ProposalView } from '@/features/designations/ProposalView'

export const metadata: Metadata = {
  title: 'What is being proposed',
  description: 'Read what NDI is asking of your organisation, then decide.',
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<React.JSX.Element> {
  const { id } = await params
  return (
    <Suspense fallback={null}>
      <ProposalView id={id} />
    </Suspense>
  )
}
