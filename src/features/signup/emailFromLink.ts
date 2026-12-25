import { z } from 'zod'

const address = z.string().email()

/**
 * The address an emailed link carries after its `#` (`…#email=`), so the
 * person who opened it doesn't have to type it again. It goes after the `#`
 * because browsers never send that part to a server, so invitees' addresses
 * stay out of access logs and Referer headers. Empty when the link has none,
 * or what it has isn't an address. It only fills a field: signing in still
 * needs the password, and the platform checks who may answer an invitation.
 */
export function emailFromLink(hash: string | null | undefined): string {
  const fragment = new URLSearchParams((hash ?? '').replace(/^#/, ''))
  // A "+" left unencoded in a link arrives as a space.
  const value = (fragment.get('email') ?? '').trim().replace(/ /g, '+')
  return address.safeParse(value).success ? value : ''
}

/** `url` with the address after its `#`, to carry it on to the next screen. */
export function withEmail(url: string, email: string): string {
  return email ? `${url}#email=${encodeURIComponent(email)}` : url
}
