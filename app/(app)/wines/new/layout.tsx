import type { Metadata } from 'next'

// page.tsx is a client component and can't export metadata itself.
export const metadata: Metadata = { title: 'Add Wine' }

export default function AddWineLayout({ children }: { children: React.ReactNode }): React.ReactNode {
  return children
}
