import { Metadata } from 'next'
import React from 'react'
import { StopView } from '@/features/adoption/StopView'

export const metadata: Metadata = {
  title: 'Stop something',
  description: 'Stop an entity type, or change what people are asked.',
}

export default function Page(): React.JSX.Element {
  return <StopView />
}
