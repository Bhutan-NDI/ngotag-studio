import type { Designation, ScopeOption } from './designationContract'

import { SCOPE_CHOICES } from '@/features/platformInvitations/scopeOptions'

/**
 * The choices, with who already holds each: one authority at a time for an
 * entity type (P6), so a held one can't be chosen. They are the invitation
 * form's own, so both ways to a designation record the same identifiers.
 */
export function scopeOptionsFrom(active: Designation[]): ScopeOption[] {
  const heldBy = new Map<string, string>()
  active
    .filter((designation) => designation.status === 'ACTIVE')
    .forEach((designation) => {
      designation.scope.forEach((pair) => {
        heldBy.set(pair.entityType, designation.organisation.name)
      })
    })
  return SCOPE_CHOICES.map(({ entityType, credentialType }) => ({
    entityType,
    credentialType,
    heldBy: heldBy.get(entityType),
  }))
}
