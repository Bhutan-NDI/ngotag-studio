import {
  parseBlockedAction,
  safeReturnTo,
} from '@/features/identity/identityConfirmation'

import ConfirmIdentity from '@/features/identity/components/ConfirmIdentity'
import PageContainer from '@/components/layout/page-container'
import React from 'react'

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

/**
 * SCR-ONB-06 Confirm your identity. From a blocked action (FLOW-ONB-02 E15):
 * `?returnTo=<path>&action=<invite|approve-invitation|accept-invitation|decide-designation|restore-ndi-access>`,
 * built with confirmIdentityHref(). Only a Studio path is followed.
 */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    returnTo?: string | string[]
    action?: string | string[]
  }>
}): Promise<React.JSX.Element> {
  const params = await searchParams
  return (
    <PageContainer>
      <ConfirmIdentity
        returnTo={safeReturnTo(first(params.returnTo))}
        action={parseBlockedAction(first(params.action))}
      />
    </PageContainer>
  )
}
