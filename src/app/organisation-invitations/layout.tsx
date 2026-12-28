import React, { type ReactNode } from 'react'

import { requireDesignations } from '@/features/designations/designationsFlag'

export default function Layout({
  children,
}: {
  children: ReactNode
}): React.JSX.Element {
  requireDesignations()
  return <>{children}</>
}
