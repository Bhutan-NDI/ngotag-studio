import { Metadata } from 'next'
import React from 'react'
import { ReviewRequestView } from '@/features/adoption/ReviewRequestView'

export const metadata: Metadata = {
  title: 'What people will be asked',
  description: 'Review what people will be asked before you adopt it.',
}

type Params = Promise<{ readonly entityType: string }>

export default async function Page({
  params,
}: {
  readonly params: Params
}): Promise<React.JSX.Element> {
  const { entityType } = await params
  return <ReviewRequestView entityType={decodeURIComponent(entityType)} />
}
