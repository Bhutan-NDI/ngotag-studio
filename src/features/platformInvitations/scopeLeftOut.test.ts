import { describe, expect, it } from 'vitest'
import { invitationCopy } from '@/config/copy/invitations'

const { scopeLeftOut } = invitationCopy.invite

describe('the note naming scope left out of a correction', () => {
  it('speaks of one pair in the singular', () => {
    expect(scopeLeftOut(['SOLE — TradeLicence'])).toBe(
      'The invitation you are correcting also covered SOLE — TradeLicence, which isn’t on the list any more, so it isn’t ticked. Choose again if it should still be covered.',
    )
  })

  it('lists several pairs and speaks of them in the plural', () => {
    const note = scopeLeftOut(['A — X', 'B — Y', 'C — Z'])
    expect(note).toContain('covered A — X, B — Y and C — Z, which aren’t')
    expect(note).toContain('so they aren’t ticked')
    expect(note).toContain('if they should still be covered')
  })
})
