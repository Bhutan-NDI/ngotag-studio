import { describe, expect, it } from 'vitest'
import { needsApproval } from './InviteFormView'

describe('needsApproval (FLOW-ONB-02 P3)', () => {
  it('claims nothing for an organisation until a purpose is chosen', () => {
    expect(needsApproval('ORGANISATION', '')).toBe(false)
  })

  it('follows the purpose once chosen', () => {
    expect(needsApproval('ORGANISATION', 'FOUNDATIONAL_ISSUER')).toBe(true)
    expect(needsApproval('ORGANISATION', 'BUSINESS_REGISTRATION')).toBe(false)
  })

  it('always needs it for an administrator, unless the root account issues it', () => {
    expect(needsApproval('PLATFORM_ADMIN', '')).toBe(true)
    expect(needsApproval('PLATFORM_ADMIN', '', true)).toBe(false)
  })
})
