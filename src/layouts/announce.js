import { createContext, useContext } from 'react'

// Separate from RootLayout so that file only exports components (keeps fast refresh working).
export const AnnounceContext = createContext(() => {})

/** Returns a function that reads a message aloud through the shared aria-live region. */
export function useAnnounce() {
  return useContext(AnnounceContext)
}
