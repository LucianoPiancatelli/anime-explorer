import { Link } from 'react-router'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'

export default function NotFoundPage() {
  useDocumentTitle('Página no encontrada')

  return (
    <section>
      <h1 className="font-display text-3xl sm:text-5xl">Página no encontrada</h1>
      <p className="mt-4 text-lg">La dirección no existe o cambió.</p>
      <Link to="/" className="button button-primary mt-6">
        Volver a Explorar
      </Link>
    </section>
  )
}
