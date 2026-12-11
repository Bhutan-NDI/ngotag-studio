import { Metadata } from 'next'
import React from 'react'
import { StopView } from '@/features/adoption/StopView'
import { stopChoiceFromQuery } from '@/features/adoption/adoptionContract'

export const metadata: Metadata = {
  title: 'Stop something',
  description:
    'Pause NDI’s access, stop an entity type, or change what is asked.',
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ option?: string }>
}): Promise<React.JSX.Element> {
  const { option } = await searchParams
  return <StopView initialChoice={stopChoiceFromQuery(option)} />
}
