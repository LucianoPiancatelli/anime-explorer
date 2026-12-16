import { useCallback, useRef, useState } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router'
import { useLibrary } from '../hooks/useLibrary.js'
import { AnnounceContext } from './announce.js'

const REPO_URL = 'https://github.com/LucianoPiancatelli/anime-explorer'

const navLinkClass = ({ isActive }) =>
  `nav-link flex min-h-11 items-center gap-2 whitespace-nowrap px-1 font-bold ${isActive ? 'is-active' : ''}`

export default function RootLayout() {
  const [message, setMessage] = useState('')
  const timeoutRef = useRef(null)
  const { library } = useLibrary()
  const savedCount = Object.keys(library).length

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
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
      >
        Saltar al contenido
      </a>
      <div className="@container flex min-h-screen flex-col">
        <header>
          <nav aria-label="Principal" className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3">
            <Link viewTransition to="/" className="group flex min-h-11 items-center gap-2 font-display text-lg min-[360px]:text-2xl">
              <img
                src="/favicon.svg"
                alt=""
                width="36"
                height="36"
                className="transition-transform duration-700 group-hover:rotate-360"
              />
              Kaiten
            </Link>
            <ul className="flex gap-3 sm:gap-5">
              <li>
                <NavLink viewTransition to="/" end className={navLinkClass}>
                  Explorar
                </NavLink>
              </li>
              <li>
                <NavLink viewTransition to="/mi-lista" className={navLinkClass}>
                  Mi lista
                  {savedCount > 0 && (
                    <span key={savedCount} className="pop min-w-7 rounded-full bg-ink px-2 py-0.5 text-center text-sm text-paper">
                      {savedCount}
                      <span className="sr-only"> títulos</span>
                    </span>
                  )}
                </NavLink>
              </li>
            </ul>
          </nav>
        </header>
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-4 sm:pt-8">
          <Outlet />
        </main>
        <footer className="bg-ink text-paper">
          <p className="mx-auto max-w-6xl px-4 py-6 text-sm [&_a]:underline">
            Hecho por Luciano Piancatelli. El código está en <a href={REPO_URL}>GitHub</a> y los datos son de{' '}
            <a href="https://anilist.co">AniList</a>.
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
