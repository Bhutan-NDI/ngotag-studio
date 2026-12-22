import { DesignationReviewView } from '@/features/designations/DesignationReviewView'
import { Metadata } from 'next'
import { PlatformAdminGate } from '@/features/platformInvitations/PlatformAdminGate'
import React from 'react'

export const metadata: Metadata = {
  title: 'Designation',
  description: 'See what is being designated, and decide on it.',
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<React.JSX.Element> {
  const { id } = await params
  return (
    <PlatformAdminGate>
      <DesignationReviewView id={id} />
    </PlatformAdminGate>
  )
}
