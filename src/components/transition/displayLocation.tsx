import { createContext, useContext, type ReactNode } from 'react'
import type { Location } from 'react-router-dom'

const DisplayLocationContext = createContext<Location | null>(null)

export function DisplayLocationProvider({
  value,
  children,
}: {
  value: Location
  children: ReactNode
}) {
  return <DisplayLocationContext.Provider value={value}>{children}</DisplayLocationContext.Provider>
}

/** Location currently painted in the shell (may lag the router during a page-turn). */
export function useDisplayLocation() {
  const display = useContext(DisplayLocationContext)
  if (!display) {
    throw new Error('useDisplayLocation requires DisplayLocationProvider')
  }
  return display
}
