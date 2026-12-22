import { ActivationResultView } from '@/features/designations/ActivationResultView'
import { Metadata } from 'next'
import { PlatformAdminGate } from '@/features/platformInvitations/PlatformAdminGate'
import React from 'react'

export const metadata: Metadata = {
  title: 'Activation result',
  description:
    'The checks that must pass before an organisation is switched on.',
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<React.JSX.Element> {
  const { id } = await params
  return (
    <PlatformAdminGate>
      <ActivationResultView id={id} />
    </PlatformAdminGate>
  )
}
