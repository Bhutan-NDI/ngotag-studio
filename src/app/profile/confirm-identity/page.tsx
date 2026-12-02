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
 * SCR-ONB-06 Confirm your identity, and the return route the NDI Hosted
 * Verification page comes back to.
 *
 * - From a blocked action (FLOW-ONB-02 E15):
 *   `?returnTo=<path>&action=<invite|approve-invitation|accept-invitation>`,
 *   built with confirmIdentityHref(). Only a Studio path is followed.
 * - Back from the hosted page: `?response_code=<code>` or `?error=<reason>`.
 *   The reason is a hint only (HVP-DL DL-019).
 */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    returnTo?: string | string[]
    action?: string | string[]
    response_code?: string | string[]
    error?: string | string[]
  }>
}): Promise<React.JSX.Element> {
  const params = await searchParams
  return (
    <PageContainer>
      <ConfirmIdentity
        returnTo={safeReturnTo(first(params.returnTo))}
        action={parseBlockedAction(first(params.action))}
        responseCode={first(params.response_code) || undefined}
        returnError={first(params.error) || undefined}
      />
    </PageContainer>
  )
}
