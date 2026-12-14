import { Bookmark, LayoutDashboard, Wine, Map, Info, User, type LucideIcon } from 'lucide-react'

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
}

// Shared by the desktop Sidebar and the mobile BottomNav so the two can't drift.
export const primaryNavItems: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/wines', label: 'Wines', icon: Wine },
  { href: '/map', label: 'Map', icon: Map },
]

// Not in primaryNavItems: the mobile BottomNav has no free slot, so it lives
// in the Account menu there.
export const wantToTryNavItem: NavItem = { href: '/want-to-try', label: 'Want to Try', icon: Bookmark }

export const aboutNavItem: NavItem = { href: '/about', label: 'About', icon: Info }

export const profileNavItem: NavItem = { href: '/profile', label: 'Profile', icon: User }

export const addWineHref = '/wines/new'

export function isNavActive(currentPath: string, href: string): boolean {
  return currentPath === href || currentPath.startsWith(href + '/')
}
