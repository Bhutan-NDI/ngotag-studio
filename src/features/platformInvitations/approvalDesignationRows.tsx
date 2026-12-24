import type { DetailItem } from '@/components/bhutanndi/ui/DetailList'
import type { OrganisationInvitation } from './invitationContract'
import React from 'react'
import { approvalDesignation } from './approvalDesignation'
import { invitationCopy } from '@/config/copy/invitations'

const copy = invitationCopy.approvals

/** The detail rows for {@link approvalDesignation}: none unless it applies. */
export function designationRows(
  invitation: OrganisationInvitation,
): DetailItem[] {
  const found = approvalDesignation(invitation)
  if (found.state === 'none') {
    return []
  }
  if (found.state === 'missing') {
    return [{ label: copy.willConfirm, value: copy.designationMissing }]
  }
  return [
    {
      label: copy.willConfirm,
      value: (
        <ul className="m-0 list-none p-0">
          {found.lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      ),
    },
    { label: copy.legalBasis, value: found.legalBasis },
  ]
}
