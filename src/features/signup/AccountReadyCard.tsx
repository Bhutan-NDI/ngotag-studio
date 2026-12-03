'use client'

import { Building2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/bhutanndi/ui/EmptyState'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { Icon } from '@/components/bhutanndi/ui/icons'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import React from 'react'
import { hardNavigate } from '@/utils/navigation'
import { isBhutanndiTheme } from '@/lib/active-theme'
import { signUpCopy } from '@/config/copy/onboarding'

/**
 * Where "Add your organisation" goes. Entity verification (Flow 2,
 * FLOW-ORG-01) is not built in Studio yet, so this is today's
 * create-organisation page until it is.
 */
export const ADD_ORGANISATION_ROUTE = '/create-organization'

const copy = signUpCopy.accountReady

/**
 * SCR-ONB-05 — You're in, what next (empty state). Says plainly that the
 * account can do nothing yet and offers the one next step (UX-EW-01 UN-04,
 * UC-04): a dashboard that looks functional but is empty reads as broken.
 */
export function AccountReadyCard(): React.JSX.Element {
  const addOrganisation = (): void => hardNavigate(ADD_ORGANISATION_ROUTE)

  if (isBhutanndiTheme()) {
    return (
      <Panel className="mb-6">
        <EmptyState
          icon="building"
          title={copy.heading}
          message={copy.body}
          action={
            <div className="flex flex-col items-center gap-4">
              <GradientButton onClick={addOrganisation}>
                {copy.addOrganisation}
                <Icon name="arrowRight" size={16} strokeWidth={2} />
              </GradientButton>
              <p className="text-bhutanndi-faint m-0 max-w-[46ch] text-[12.5px] leading-[1.55]">
                {copy.expectingInvitation}
              </p>
            </div>
          }
        />
      </Panel>
    )
  }

  return (
    <div className="mb-6 flex flex-col items-center gap-4 rounded-md border p-8 text-center shadow-sm">
      <Building2
        aria-hidden="true"
        className="text-muted-foreground h-10 w-10"
        strokeWidth={1.5}
      />
      <div>
        <h2 className="text-xl font-semibold">{copy.heading}</h2>
        <p className="text-muted-foreground mx-auto mt-2 max-w-[46ch] text-sm leading-relaxed">
          {copy.body}
        </p>
      </div>
      <Button onClick={addOrganisation}>{copy.addOrganisation}</Button>
      <p className="text-muted-foreground max-w-[46ch] text-xs leading-relaxed">
        {copy.expectingInvitation}
      </p>
    </div>
  )
}
