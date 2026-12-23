import { z } from 'zod'

const address = z.string().email()

/**
 * The address a link carries as `?email=`, so the person who opened it from
 * their inbox doesn't have to type it again. Empty when the link has none, or
 * what it has isn't an address. It only fills a field: signing in still needs
 * the password, and the platform checks who may answer an invitation.
 */
export function emailFromLink(
  search: { get: (name: string) => string | null } | null | undefined,
): string {
  // A "+" left unencoded in a link arrives as a space.
  const value = (search?.get('email') ?? '').trim().replace(/ /g, '+')
  return address.safeParse(value).success ? value : ''
}

/** `url` with the address added, to carry it on to the next screen. */
export function withEmail(url: string, email: string): string {
  if (!email) {
    return url
  }
  const separator = url.includes('?') ? '&' : '?'
  return `${url}${separator}email=${encodeURIComponent(email)}`
}
