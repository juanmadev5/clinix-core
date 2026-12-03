import type { ReactNode } from 'react'
import { joinClassNames } from './classNames'

type PageWidth = 'default' | 'narrow'

const WIDTH_CLASS_NAMES: Record<PageWidth, string> = {
  default: 'max-w-6xl',
  narrow: 'max-w-3xl',
}

interface PageContainerProps {
  width?: PageWidth
  children: ReactNode
}

/** The content column every screen sits in - one max width and vertical rhythm for the whole app. */
export function PageContainer({ width = 'default', children }: PageContainerProps) {
  return <div className={joinClassNames('mx-auto flex w-full flex-col gap-6', WIDTH_CLASS_NAMES[width])}>{children}</div>
}
