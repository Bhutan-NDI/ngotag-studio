import { Metadata } from 'next'
import React from 'react'
import { StopView } from '@/features/adoption/StopView'

export const metadata: Metadata = {
  title: 'Stop something',
  description:
    'Pause NDI’s access, stop an entity type, or change what is asked.',
}

export default function Page(): React.JSX.Element {
  return <StopView />
}
