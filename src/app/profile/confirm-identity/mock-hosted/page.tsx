import MockHostedPage from '@/features/identity/components/MockHostedPage'
import PageContainer from '@/components/layout/page-container'
import React from 'react'
import { isIdentityConfirmationMocked } from '@/features/identity/mockIdentityConfirmation'
import { notFound } from 'next/navigation'

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

/** MOCK DATA ONLY: stands in for id.bhutanndi.com. Absent unless the mock is on. */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    request?: string | string[]
    redirectUri?: string | string[]
  }>
}): Promise<React.JSX.Element> {
  if (!isIdentityConfirmationMocked) {
    notFound()
  }
  const params = await searchParams
  return (
    <PageContainer>
      <MockHostedPage
        requestId={first(params.request) ?? 'mock'}
        redirectUri={first(params.redirectUri) ?? ''}
      />
    </PageContainer>
  )
}
