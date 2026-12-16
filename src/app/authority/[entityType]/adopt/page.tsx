import { AdoptView } from '@/features/adoption/AdoptView'
import { Metadata } from 'next'
import React from 'react'

export const metadata: Metadata = {
  title: 'Adopt',
  description: 'Adopt what people will be asked, in your organisation’s name.',
}

type Params = Promise<{ readonly entityType: string }>

export default async function Page({
  params,
}: {
  readonly params: Params
}): Promise<React.JSX.Element> {
  const { entityType } = await params
  return <AdoptView entityType={decodeURIComponent(entityType)} />
}
