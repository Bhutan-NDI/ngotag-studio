import type { NavItem } from '../../../../types'

/**
 * The authority console, in the main menu after Credentials as in the
 * prototype, and only for an organisation that has a designation. Bhutanndi
 * only, so it is added here rather than to the shared `navItems`.
 */
const AUTHORITY_NAV_ITEM: NavItem = {
  title: 'Authority',
  url: '/authority',
  icon: 'certificate',
  isActive: false,
  items: [],
}

export function withAuthority(items: NavItem[]): NavItem[] {
  const after = items.findIndex((item) => item.title === 'Credentials') + 1
  return [...items.slice(0, after), AUTHORITY_NAV_ITEM, ...items.slice(after)]
}
