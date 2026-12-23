import { afterRefusal, invitedRegistrationOf } from './invitedRegistration'
import { describe, expect, it } from 'vitest'

import type { InviteeView } from '@/features/platformInvitations/invitationContract'

const view: InviteeView = {
  id: 'invitation-1',
  kind: 'ORGANISATION',
  status: 'ACCEPTED',
  invitedBy: null,
  orgName: 'Department of Trade',
  registrationNumber: null,
  purpose: 'FOUNDATIONAL_ISSUER',
  purposeNote: null,
  expiresAt: null,
}

describe('invitedRegistrationOf', () => {
  it('takes the name and id from an accepted foundational-issuer invitation', () => {
    expect(invitedRegistrationOf(view)).toEqual({
      invitationId: 'invitation-1',
      name: 'Department of Trade',
      registeredOrgId: null,
    })
  })

  it('says which organisation was already recorded', () => {
    expect(
      invitedRegistrationOf({ ...view, registeredOrgId: 'org-1' })
        ?.registeredOrgId,
    ).toBe('org-1')
  })

  it('leaves every other invitation to ordinary registration', () => {
    expect(invitedRegistrationOf({ ...view, status: 'PENDING' })).toBeNull()
    expect(invitedRegistrationOf({ ...view, purpose: null })).toBeNull()
    expect(invitedRegistrationOf({ ...view, orgName: null })).toBeNull()
  })
})

describe('afterRefusal', () => {
  it('goes on to the wallet when the organisation is already registered', () => {
    expect(afterRefusal(409, 'org-1')).toBe('continue-setup')
  })

  it('shows the platform’s reason for any other refusal', () => {
    expect(afterRefusal(409, null)).toBe('show-message')
    expect(afterRefusal(400, null)).toBe('show-message')
    expect(afterRefusal(403, 'org-1')).toBe('show-message')
    expect(afterRefusal(undefined, null)).toBe('show-message')
  })

  it('asks the official to finish a set-up that failed part-way (E11)', () => {
    expect(afterRefusal(500, null)).toBe('not-set-up')
  })
})
