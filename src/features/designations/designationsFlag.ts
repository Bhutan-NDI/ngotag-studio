import { notFound } from 'next/navigation'

/**
 * The designation screens (Flow 5) are built on sample data and are off by
 * default. The sidebar hides their links, and each designation route calls
 * `requireDesignations` so a typed address doesn't reach it either. Routes
 * under /authority call it one by one, not through a layout, so the adoption
 * screens that share the prefix are not switched off with it. The page at
 * /authority is the adoption console's: it includes the designation section
 * only while `DESIGNATIONS_ENABLED` is on.
 */
export const DESIGNATIONS_ENABLED =
  process.env.NEXT_PUBLIC_DESIGNATIONS_ENABLED === 'true'

/** Server-side gate for a route: with the flag off it is a 404. */
export function requireDesignations(): void {
  if (!DESIGNATIONS_ENABLED) {
    notFound()
  }
}
