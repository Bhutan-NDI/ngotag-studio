import ConfirmIdentity from '@/features/identity/components/ConfirmIdentity'
import PageContainer from '@/components/layout/page-container'
import React from 'react'
import { safeReturnTo } from '@/features/identity/identityConfirmation'

/**
 * Profile → Confirm your identity (SCR-ONB-06). `?returnTo=` brings the person
 * back to the action that needed it; only a Studio path is followed.
 */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string | string[] }>
}): Promise<React.JSX.Element> {
  const { returnTo } = await searchParams
  return (
    <PageContainer>
      <ConfirmIdentity
        returnTo={safeReturnTo(
          Array.isArray(returnTo) ? returnTo[0] : returnTo,
        )}
      />
    </PageContainer>
  )
}
