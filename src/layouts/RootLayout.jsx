import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { NavLink, Outlet, ScrollRestoration } from 'react-router'

const AnnounceContext = createContext(() => {})

// Returns a function that reads a message aloud through the shared aria-live region.
export function useAnnounce() {
  return useContext(AnnounceContext)
}

const navLinkClass = ({ isActive }) =>
  `whitespace-nowrap rounded-md px-3 py-2 font-medium ${isActive ? 'bg-surface-2 text-text' : 'text-muted hover:text-text'}`

export default function RootLayout() {
  const [message, setMessage] = useState('')
  const timeoutRef = useRef(null)

  const announce = useCallback((text) => {
    // Clear first so repeating the same message is announced again.
    setMessage('')
    clearTimeout(timeoutRef.current)
    timeoutRef.current = setTimeout(() => setMessage(text), 100)
  }, [])

  return (
    <AnnounceContext.Provider value={announce}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-ink"
      >
        Saltar al contenido
      </a>
      <div className="flex min-h-screen flex-col">
        <header className="border-b border-border bg-surface">
          <nav
            aria-label="Principal"
            className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3"
          >
            <NavLink to="/" className="text-base font-semibold leading-tight text-text sm:text-lg">
              Explorador de anime y manga
            </NavLink>
            <ul className="flex gap-2">
              <li>
                <NavLink to="/" end className={navLinkClass}>
                  Explorar
                </NavLink>
              </li>
              <li>
                <NavLink to="/mi-lista" className={navLinkClass}>
                  Mi lista
                </NavLink>
              </li>
            </ul>
          </nav>
        </header>
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
          <Outlet />
        </main>
        <footer className="border-t border-border bg-surface">
          <p className="mx-auto max-w-6xl px-4 py-4 text-sm text-muted">
            Datos de{' '}
            <a href="https://anilist.co" className="text-text underline">
              AniList
            </a>
            . Proyecto de portfolio.
          </p>
        </footer>
      </div>
      <p aria-live="polite" className="sr-only">
        {message}
      </p>
      <ScrollRestoration />
    </AnnounceContext.Provider>
  )
}
