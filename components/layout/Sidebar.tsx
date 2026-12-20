'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { ChevronsUpDown } from 'lucide-react'
import { AccountInitial, AccountMenuContent } from './AccountMenuContent'
import { aboutNavItem, isNavActive, primaryNavItems, wantToTryNavItem } from './nav-items'

interface SidebarProps {
  currentPath: string
  userEmail: string | null
  displayName: string | null
}

const navItems = [...primaryNavItems, wantToTryNavItem, aboutNavItem]

// Desktop only — on mobile, BottomNav covers every destination.
export function Sidebar({ currentPath, userEmail, displayName }: SidebarProps) {
  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-card md:flex">
      {/* Logo/Brand */}
      <div className="p-6 border-b border-border">
        <h1 className="text-2xl font-medium italic text-foreground">DamnUncorked</h1>
        <p className="text-xs text-muted-foreground mt-1">Wine Logger</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = isNavActive(currentPath, href)
          return (
            <Button
              key={href}
              variant={active ? 'default' : 'ghost'}
              className="w-full justify-start"
              asChild
            >
              <Link href={href} aria-current={active ? 'page' : undefined}>
                <Icon className="mr-2 h-4 w-4" />
                {label}
              </Link>
            </Button>
          )
        })}
      </nav>

      {/* Footer — account menu */}
      <div className="p-4 border-t border-border">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="w-full justify-start gap-2 px-2"
            >
              <AccountInitial name={displayName} />
              <span className="flex-1 truncate text-left text-sm">
                {displayName ?? 'Account'}
              </span>
              <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <AccountMenuContent userEmail={userEmail} />
        </DropdownMenu>
        <p className="mt-2 px-2 text-xs text-muted-foreground">v0.10.0</p>
      </div>
    </aside>
  )
}
