import { useEffect } from 'react'

const APP_NAME = 'Kaiten'

/** Names the browser tab after the page, and goes back to the app's name when the page is left. */
export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME
    return () => {
      document.title = APP_NAME
    }
  }, [title])
}
