import { Link } from 'react-router'

export default function NotFoundPage() {
  return (
    <section>
      <h1 className="text-2xl font-semibold">Página no encontrada</h1>
      <p className="mt-2 text-muted">La dirección no existe o cambió.</p>
      <Link to="/" className="mt-4 inline-block text-accent underline">
        Volver a Explorar
      </Link>
    </section>
  )
}
