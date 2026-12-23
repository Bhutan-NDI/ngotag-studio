import { useEffect, useState } from 'react'
import { emailFromLink } from './emailFromLink'

/**
 * The address after the `#` of the page's link. Empty on the first render:
 * only the browser can see that part, so it is read once the page is there.
 */
export function useLinkEmail(): string {
  const [email, setEmail] = useState('')
  useEffect(() => {
    setEmail(emailFromLink(window.location.hash))
  }, [])
  return email
}
