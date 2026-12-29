'use client'

import {
  CONFIRM_IDENTITY_PATH,
  type IdentityProfileFlags,
  showsSettingsEntry,
} from '@/features/identity/identityConfirmation'

import React, { useEffect, useState } from 'react'
import {
  isIdentityConfirmationMocked,
  mockProfileFlags,
} from '@/features/identity/mockIdentityConfirmation'

import { DESIGNATIONS_ENABLED } from '@/features/designations/designationsFlag'
import { Icon } from '@/components/bhutanndi/ui/icons'
import Link from 'next/link'
import { confirmIdentityText as t } from '@/features/identity/strings'

/**
 * The account-settings entry to SCR-ONB-06. Offered only while a personal
 * account is unanchored; absent once it is, and for role accounts such as the
 * NDI root account (SCR-ONB-06 Disabled). Shows no name, CID or anchor. Absent
 * for everyone while the build has the page off.
 */
export function IdentityStatusLine({
  flags,
  bhutanndi,
}: {
  flags: IdentityProfileFlags | null | undefined
  bhutanndi: boolean
}): React.JSX.Element | null {
  /* Mock data: read after mounting, as it comes from the page URL. */
  const [mockFlags, setMockFlags] = useState<IdentityProfileFlags | null>(null)
  useEffect(() => {
    if (isIdentityConfirmationMocked) {
      setMockFlags(mockProfileFlags())
    }
  }, [])

  if (
    !DESIGNATIONS_ENABLED ||
    !showsSettingsEntry(isIdentityConfirmationMocked ? mockFlags : flags)
  ) {
    return null
  }
  return (
    <Link
      href={CONFIRM_IDENTITY_PATH}
      className={`inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline ${
        bhutanndi ? 'text-bhutanndi-accent' : 'text-primary'
      }`}
    >
      <Icon name="shieldCheck" size={15} strokeWidth={1.9} />
      {t.pageTitle}
    </Link>
  )
}
