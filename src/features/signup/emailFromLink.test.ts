import { describe, expect, it } from 'vitest'
import { emailFromLink, withEmail } from './emailFromLink'

describe('emailFromLink', () => {
  it('reads the address after the #, as the platform sends it', () => {
    expect(emailFromLink('#email=dorji%40moice.gov.bt')).toBe(
      'dorji@moice.gov.bt',
    )
  })

  it('keeps a plus address, encoded or not', () => {
    expect(emailFromLink('#email=a%2Bb%40example.bt')).toBe('a+b@example.bt')
    expect(emailFromLink('#email=a+b@example.bt')).toBe('a+b@example.bt')
  })

  it('gives nothing when there is no address, or it is not one', () => {
    expect(emailFromLink('')).toBe('')
    expect(emailFromLink('#email=')).toBe('')
    expect(emailFromLink('#email=not-an-address')).toBe('')
    expect(emailFromLink('#section')).toBe('')
    expect(emailFromLink(null)).toBe('')
  })
})

describe('withEmail', () => {
  it('adds the address after the #, so it is never sent to a server', () => {
    expect(withEmail('/sign-in', 'a+b@example.bt')).toBe(
      '/sign-in#email=a%2Bb%40example.bt',
    )
    expect(withEmail('/sign-in?redirectTo=%2Fx', 'a@b.bt')).toBe(
      '/sign-in?redirectTo=%2Fx#email=a%40b.bt',
    )
  })

  it('leaves the link alone without an address', () => {
    expect(withEmail('/sign-up', '')).toBe('/sign-up')
  })
})
