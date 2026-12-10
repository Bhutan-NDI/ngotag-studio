import { AuthorityConsoleView } from '@/features/adoption/AuthorityConsoleView'
import { Metadata } from 'next'
import React from 'react'

export const metadata: Metadata = {
  title: 'Live in your name',
  description: 'Everything people are asked in your organisation’s name.',
}

export default function Page(): React.JSX.Element {
  return <AuthorityConsoleView />
}
