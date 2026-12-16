import { createContext, useContext } from 'react'
import type { Client } from '../shared/api'
import type { Session, Overview, GuestPass, Page } from '../shared/types'

export type AppState = Overview & {
  client: Client
  session: Session
  demo: boolean
  revision: number
  passes: GuestPass[]
  addPass: (p: GuestPass) => void
  go: (p: Page) => void
  refresh: () => Promise<void>
  toast: (msg: string) => void
}
export const AppContext = createContext<AppState | null>(null)
export function useApp() {
  const app = useContext(AppContext)
  if (!app) throw Error('Thiếu phiên làm việc')
  return app
}
