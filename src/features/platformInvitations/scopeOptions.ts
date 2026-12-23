import type { DesignationScopeItem } from './invitationContract'

/**
 * What a foundational-issuer invitation can name as its scope: the one place
 * the choices live. The platform takes any text for these and will check them
 * against the same list once its codes are fixed (EW-FLOW2-SD §2.2), so the
 * identifiers here have to match that list exactly.
 *
 * PLACEHOLDER VALUES. The list is waiting on the first-release authority's
 * entity types and BICMA's artefact agreement; Kinzang will send the final
 * identifiers and labels. Replace the entries below and nothing else changes.
 */
export interface ScopeChoice extends DesignationScopeItem {
  entityTypeLabel: string
  credentialTypeLabel: string
}

export const SCOPE_CHOICES: ScopeChoice[] = [
  {
    entityType: 'PRIVATE_LIMITED_COMPANY',
    entityTypeLabel: 'Private limited companies',
    credentialType: 'CompanyRegistration',
    credentialTypeLabel: 'Company registration',
  },
  {
    entityType: 'PUBLIC_LIMITED_COMPANY',
    entityTypeLabel: 'Public limited companies',
    credentialType: 'CompanyRegistration',
    credentialTypeLabel: 'Company registration',
  },
]

/** The platform refuses a scope naming more distinct credential types (FLOW-ORG-02 AC-24). */
export const MAX_SCOPE_CREDENTIAL_TYPES = 10

/** One pair as a single string, for a checkbox or a link. */
export const scopeKey = (pair: DesignationScopeItem): string =>
  `${pair.entityType}|${pair.credentialType}`

/** "Private limited companies — Company registration". */
export const choiceLine = (choice: ScopeChoice): string =>
  `${choice.entityTypeLabel} — ${choice.credentialTypeLabel}`

/** Only keys that are still on the list: a stale link can't carry others in. */
export const knownScopeKeys = (keys: string[]): string[] =>
  SCOPE_CHOICES.map(scopeKey).filter((key) => keys.includes(key))

/** The pairs the platform is sent, in the list's order, for the keys chosen. */
export const scopeFromKeys = (keys: string[]): DesignationScopeItem[] =>
  SCOPE_CHOICES.filter((choice) => keys.includes(scopeKey(choice))).map(
    ({ entityType, credentialType }) => ({ entityType, credentialType }),
  )

export const hasTooManyCredentialTypes = (
  scope: DesignationScopeItem[],
): boolean =>
  new Set(scope.map((pair) => pair.credentialType)).size >
  MAX_SCOPE_CREDENTIAL_TYPES

/**
 * A designation's scope in words, one line per pair, using the labels above.
 * A pair that isn't on the list (the list changes, or the platform holds an
 * older value) shows its identifiers rather than being dropped.
 */
export const scopeLines = (scope: DesignationScopeItem[]): string[] =>
  scope.map((pair) => {
    const choice = SCOPE_CHOICES.find(
      (item) => scopeKey(item) === scopeKey(pair),
    )
    return choice
      ? choiceLine(choice)
      : `${pair.entityType} — ${pair.credentialType}`
  })

/**
 * Keys from a link or an earlier invitation that are no longer on the list.
 * "Correct the address" can't tick them, so the form says which were left out
 * instead of quietly sending a narrower scope.
 */
export const unknownScopeKeys = (keys: string[]): string[] =>
  keys.filter(
    (key) => !SCOPE_CHOICES.some((choice) => scopeKey(choice) === key),
  )

/** A key as a line for the person to read, with its identifiers as they are. */
export const scopeKeyLine = (key: string): string => key.replace('|', ' — ')
