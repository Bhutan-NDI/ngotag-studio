import { notFound } from 'next/navigation'

/**
 * The designation and adoption screens (Flow 5) are built on sample data and
 * are off by default. The sidebar hides their links, and the layouts of
 * /platform/designations and /authority call `requireDesignations`, so a typed
 * address doesn't reach any page under them either.
 */
export const DESIGNATIONS_ENABLED =
  process.env.NEXT_PUBLIC_DESIGNATIONS_ENABLED === 'true'

/** Server-side gate for a route: with the flag off it is a 404. */
export function requireDesignations(): void {
  if (!DESIGNATIONS_ENABLED) {
    notFound()
  }
}
