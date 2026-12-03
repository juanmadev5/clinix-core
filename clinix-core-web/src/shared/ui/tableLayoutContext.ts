import { createContext, useContext } from 'react'

/** Whether the enclosing `Table` collapses into stacked label/value cards below `sm`. */
export const TableLayoutContext = createContext(false)

export function useIsTableStackedOnMobile(): boolean {
  return useContext(TableLayoutContext)
}
