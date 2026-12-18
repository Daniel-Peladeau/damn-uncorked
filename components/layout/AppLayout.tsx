'use client'

import { useState, ViewTransition } from 'react'
import { usePathname } from 'next/navigation'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'
import { BottomNav } from './BottomNav'
import { BreadcrumbLabelsProvider } from './BreadcrumbLabels'
import { CommandPalette } from '@/components/CommandPalette'
import { Toaster } from '@/components/ui/sonner'
import { FlashToast } from './FlashToast'

interface AppLayoutProps {
  children: React.ReactNode
  userEmail: string | null
  displayName: string | null
}

export function AppLayout({ children, userEmail, displayName }: AppLayoutProps) {
  const pathname = usePathname()
  const [paletteOpen, setPaletteOpen] = useState(false)

  return (
    <BreadcrumbLabelsProvider>
      {/* viewport-fit=cover (app/layout.tsx) lets the page run under a landscape notch */}
      <div className="flex h-dvh bg-background pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
        {/* Sidebar */}
        <Sidebar currentPath={pathname} userEmail={userEmail} displayName={displayName} />

        {/* Main content area */}
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Top bar */}
          <TopBar currentPath={pathname} onOpenSearch={() => setPaletteOpen(true)} />

          {/* Scrollable content — bottom padding (and scroll padding, so focused fields scroll clear) on mobile clears the fixed BottomNav */}
          <main className="flex-1 overflow-y-auto pb-[calc(4rem+env(safe-area-inset-bottom))] scroll-pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0 md:scroll-pb-0">
            <div className="container mx-auto p-6">
              {/* Keyed by pathname so each route change is an exit/enter
                  pair that cross-fades (#139); search-param changes (sort,
                  filters) keep the key and don't fade. Named shared elements
                  (wine card → wine page) morph inside it. */}
              <ViewTransition key={pathname} enter="page-fade" exit="page-fade" default="none">
                <div>{children}</div>
              </ViewTransition>
            </div>
          </main>
        </div>

        <BottomNav currentPath={pathname} userEmail={userEmail} displayName={displayName} />
        <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
        {/* Above the fixed h-16 BottomNav on mobile (#138) */}
        <Toaster
          position="bottom-right"
          mobileOffset={{ bottom: 'calc(4rem + env(safe-area-inset-bottom) + 0.5rem)' }}
        />
        <FlashToast />
      </div>
    </BreadcrumbLabelsProvider>
  )
}
