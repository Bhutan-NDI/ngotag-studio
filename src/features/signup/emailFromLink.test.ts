import { describe, expect, it } from 'vitest'
import { emailFromLink, withEmail } from './emailFromLink'

const from = (query: string): string =>
  emailFromLink(new URLSearchParams(query))

describe('emailFromLink', () => {
  it('reads the address a link carries', () => {
    expect(from('email=dorji%40moice.gov.bt')).toBe('dorji@moice.gov.bt')
  })

  it('keeps a plus address, encoded or not', () => {
    expect(from('email=a%2Bb%40example.bt')).toBe('a+b@example.bt')
    expect(from('email=a+b@example.bt')).toBe('a+b@example.bt')
  })

  it('gives nothing when there is no address, or it is not one', () => {
    expect(from('')).toBe('')
    expect(from('email=')).toBe('')
    expect(from('email=not-an-address')).toBe('')
    expect(emailFromLink(null)).toBe('')
  })
})

describe('withEmail', () => {
  it('adds the address, encoded, to a link with or without a query', () => {
    expect(withEmail('/sign-in', 'a+b@example.bt')).toBe(
      '/sign-in?email=a%2Bb%40example.bt',
    )
    expect(withEmail('/sign-in?redirectTo=%2Fx', 'a@b.bt')).toBe(
      '/sign-in?redirectTo=%2Fx&email=a%40b.bt',
    )
  })

  it('leaves the link alone without an address', () => {
    expect(withEmail('/sign-up', '')).toBe('/sign-up')
  })
})
