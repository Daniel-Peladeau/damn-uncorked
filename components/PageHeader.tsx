import { ReactNode, ViewTransition } from 'react'
import { MORPH_ON_OPEN } from '@/lib/view-transitions'

interface PageHeaderProps {
  title: string
  description?: string
  action?: ReactNode
  // Shown before the title block, e.g. the wine page's label tile.
  leading?: ReactNode
  // Pairs the title with a same-named element on the previous page so it
  // morphs across the navigation (wine card → wine page, #139).
  titleTransitionName?: string
}

export function PageHeader({ title, description, action, leading, titleTransitionName }: PageHeaderProps) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-4">
        {leading}
        <div>
          <h1 className="text-3xl font-medium tracking-tight text-foreground">
            {titleTransitionName ? (
              <ViewTransition name={titleTransitionName} share={MORPH_ON_OPEN} default="none">
                {/* Tight box so the text snapshot scales instead of stretching */}
                <span className="inline-block">{title}</span>
              </ViewTransition>
            ) : (
              title
            )}
          </h1>
          {description && (
            <p className="mt-2 text-muted-foreground">{description}</p>
          )}
        </div>
      </div>
      {action && <div>{action}</div>}
    </div>
  )
}
