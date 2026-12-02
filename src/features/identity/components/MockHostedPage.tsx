'use client'

import {
  type MockHostedEnding,
  mockReturnUrl,
} from '@/features/identity/mockIdentityConfirmation'
import { PrimaryButton, SecondaryButton } from './ConfirmIdentityParts'

import { CONFIRM_IDENTITY_PATH } from '@/features/identity/identityConfirmation'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import React from 'react'
import { mockHostedText as t } from '@/features/identity/strings'

const ANSWERS: readonly [MockHostedEnding, string][] = [
  ['approve', t.approve],
  ['passport', t.approvePassport],
  ['refused', t.approveRefused],
  ['in-use', t.approveInUse],
  ['approved-but-failed', t.approvedButFailed],
]

const REASONS: readonly [MockHostedEnding, string][] = [
  ['declined', t.decline],
  ['expired', t.expire],
  ['cancelled', t.cancel],
  ['failed', t.fail],
]

/**
 * MOCK DATA ONLY: a stand-in for the NDI Hosted Verification page. Each
 * button sends the person back the way id.bhutanndi.com would. Only a return
 * to Studio's own Confirm your identity route is followed.
 */
export default function MockHostedPage({
  requestId,
  redirectUri,
}: {
  requestId: string
  redirectUri: string
}): React.JSX.Element {
  const leave = (ending: MockHostedEnding): void => {
    let target = CONFIRM_IDENTITY_PATH
    try {
      const url = new URL(redirectUri, window.location.origin)
      if (
        url.origin === window.location.origin &&
        url.pathname === CONFIRM_IDENTITY_PATH
      ) {
        target = url.toString()
      }
    } catch {
      /* Fall back to Studio's own route. */
    }
    window.location.assign(mockReturnUrl(target, requestId, ending))
  }

  return (
    <Panel className="mx-auto flex max-w-[640px] flex-col gap-5">
      <h1 className="text-bhutanndi-strong m-0 text-[20px] font-semibold">
        {t.title}
      </h1>
      <p className="text-bhutanndi-body m-0 text-[14.5px] leading-[1.65]">
        {t.intro}
      </p>
      <div className="flex flex-wrap gap-3">
        {ANSWERS.map(([ending, label]) => (
          <PrimaryButton key={ending} onClick={(): void => leave(ending)}>
            {label}
          </PrimaryButton>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        {REASONS.map(([ending, label]) => (
          <SecondaryButton key={ending} onClick={(): void => leave(ending)}>
            {label}
          </SecondaryButton>
        ))}
      </div>
    </Panel>
  )
}
