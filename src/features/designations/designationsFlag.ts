import { notFound } from 'next/navigation'

/**
 * One switch for what isn't live in production yet: designations and adoption
 * (Flow 5), NDI's invitations to agencies and administrators, and "Confirm your
 * identity" (Flow 1). It mirrors the platform's DESIGNATIONS_ENABLED, which
 * turns the same routes off, and is off by default like it. Read the same way
 * too: capitals and spaces around it don't matter.
 *
 * The sidebar and account settings hide their links. The layouts of /platform,
 * /authority, /organisation-invitations and /profile/confirm-identity call
 * `requireDesignations`, so a typed address doesn't reach a page either.
 */
export const DESIGNATIONS_ENABLED =
  process.env.NEXT_PUBLIC_DESIGNATIONS_ENABLED?.trim().toLowerCase() === 'true'

/** Server-side gate for a route: with the flag off it is a 404. */
export function requireDesignations(): void {
  if (!DESIGNATIONS_ENABLED) {
    notFound()
  }
}
