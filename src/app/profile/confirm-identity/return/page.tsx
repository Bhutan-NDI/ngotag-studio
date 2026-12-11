import ConfirmIdentity from '@/features/identity/components/ConfirmIdentity'
import PageContainer from '@/components/layout/page-container'
import React from 'react'
import { parseErrorHint } from '@/features/identity/identityConfirmation'

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

/**
 * Back from the NDI Hosted Verification page (SCR-ONB-06): the redirectUri the
 * platform registers for Studio. With `response_code`, the platform completes
 * the confirmation; with `error=<reason>`, the platform's status decides
 * (DL-019). Where to go next comes from this tab's session storage, not from
 * the address, so this link can't be crafted to send anyone elsewhere.
 */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    response_code?: string | string[]
    error?: string | string[]
  }>
}): Promise<React.JSX.Element> {
  const params = await searchParams
  return (
    <PageContainer>
      <ConfirmIdentity
        returned={{
          responseCode: first(params.response_code) || undefined,
          errorHint: parseErrorHint(first(params.error)),
        }}
      />
    </PageContainer>
  )
}
