import {
  CONFIRM_IDENTITY_PATH,
  type IdentityProfileFlags,
} from '@/features/identity/identityConfirmation'

import { Icon } from '@/components/bhutanndi/ui/icons'
import Link from 'next/link'
import React from 'react'
import { confirmIdentityText as t } from '@/features/identity/strings'

/**
 * The profile's way into "Confirm your identity": a confirmed account says so,
 * any other links to the screen. Nothing for the root account, which is never
 * tied to a person. Shows no name, CID or anchor: only whether it is confirmed.
 */
export function IdentityStatusLine({
  flags,
  bhutanndi,
}: {
  flags: IdentityProfileFlags | null | undefined
  bhutanndi: boolean
}): React.JSX.Element | null {
  if (!flags || flags.isRootAccount) {
    return null
  }
  if (flags.isIdentityConfirmed) {
    return (
      <p
        className={`m-0 inline-flex items-center gap-1.5 text-sm ${
          bhutanndi ? 'text-bhutanndi-accent' : 'text-emerald-600'
        }`}
      >
        <Icon name="shieldCheck" size={15} strokeWidth={1.9} />
        {t.profileConfirmed}
      </p>
    )
  }
  return (
    <p
      className={`m-0 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm ${
        bhutanndi ? 'text-bhutanndi-muted' : 'text-muted-foreground'
      }`}
    >
      <span className="inline-flex items-center gap-1.5">
        <Icon name="shieldAlert" size={15} strokeWidth={1.9} />
        {t.profileNotConfirmed}
      </span>
      <Link
        href={CONFIRM_IDENTITY_PATH}
        className={`font-semibold underline-offset-4 hover:underline ${
          bhutanndi ? 'text-bhutanndi-accent' : 'text-primary'
        }`}
      >
        {t.profileConfirmAction}
      </Link>
    </p>
  )
}
