import {
  MAX_SCOPE_CREDENTIAL_TYPES,
  SCOPE_CHOICES,
  hasTooManyCredentialTypes,
  knownScopeKeys,
  scopeFromKeys,
  scopeKey,
  scopeKeyLine,
  scopeLines,
  unknownScopeKeys,
} from './scopeOptions'
import { describe, expect, it } from 'vitest'

const [first] = SCOPE_CHOICES

describe('the scope a foundational-issuer invitation can name', () => {
  it('has no pair twice, so the platform never sees a repeat', () => {
    const keys = SCOPE_CHOICES.map(scopeKey)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('sends the identifiers, in the list order, for the keys chosen', () => {
    const keys = [...SCOPE_CHOICES].reverse().map(scopeKey)
    expect(scopeFromKeys(keys).map(scopeKey)).toEqual(
      SCOPE_CHOICES.map(scopeKey),
    )
    expect(scopeFromKeys([scopeKey(first)])).toEqual([
      { entityType: first.entityType, credentialType: first.credentialType },
    ])
    expect(scopeFromKeys([])).toEqual([])
  })

  it('ignores a key that is not on the list, such as one from a stale link', () => {
    expect(knownScopeKeys(['NOT|ON_THE_LIST', scopeKey(first)])).toEqual([
      scopeKey(first),
    ])
    expect(scopeFromKeys(['NOT|ON_THE_LIST'])).toEqual([])
  })

  it('counts a credential type named for several entity types once', () => {
    const many = Array.from({ length: MAX_SCOPE_CREDENTIAL_TYPES }, (_, i) => ({
      entityType: `TYPE_${i}`,
      credentialType: 'Same',
    }))
    expect(hasTooManyCredentialTypes(many)).toBe(false)
  })

  it('refuses more than ten distinct credential types', () => {
    const eleven = Array.from(
      { length: MAX_SCOPE_CREDENTIAL_TYPES + 1 },
      (_, i) => ({ entityType: 'TYPE', credentialType: `Credential${i}` }),
    )
    expect(hasTooManyCredentialTypes(eleven)).toBe(true)
    expect(hasTooManyCredentialTypes(eleven.slice(0, 10))).toBe(false)
  })
})

describe('scopeLines', () => {
  it('words each pair, and keeps the identifiers of one that is not on the list', () => {
    expect(
      scopeLines([
        { entityType: first.entityType, credentialType: first.credentialType },
        { entityType: 'OTHER', credentialType: 'Thing' },
      ]),
    ).toEqual([
      `${first.entityTypeLabel} — ${first.credentialTypeLabel}`,
      'OTHER — Thing',
    ])
  })
})

describe('unknownScopeKeys', () => {
  it('names the pairs of a corrected invitation that are not on the list, and only those', () => {
    expect(unknownScopeKeys([scopeKey(first), 'SOLE|TradeLicence'])).toEqual([
      'SOLE|TradeLicence',
    ])
    expect(unknownScopeKeys([scopeKey(first)])).toEqual([])
    expect(unknownScopeKeys([])).toEqual([])
  })

  it('shows a key with its identifiers as they are', () => {
    expect(scopeKeyLine('SOLE|TradeLicence')).toBe('SOLE — TradeLicence')
  })
})
