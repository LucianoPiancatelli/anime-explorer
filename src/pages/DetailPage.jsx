import { useEffect, useRef } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import LibraryControl from '../components/LibraryControl.jsx'
import StatusMessage from '../components/StatusMessage.jsx'
import { useLibrary } from '../hooks/useLibrary.js'
import { useMediaDetail } from '../hooks/useMediaDetail.js'
import { useAnnounce } from '../layouts/announce.js'
import {
  displayTitle,
  formatLabel,
  getAuthors,
  isAllowedMedia,
  mediaPath,
  parseMediaId,
  relationLabel,
  stripTags,
} from '../lib/media.js'
import NotFoundPage from './NotFoundPage.jsx'

const ROUTE_TYPES = ['anime', 'manga']
const APP_NAME = 'Explorador de anime y manga'

export default function DetailPage() {
  const params = useParams()
  const id = parseMediaId(params.id)

  if (!ROUTE_TYPES.includes(params.type) || id === null) return <NotFoundPage />
  // key: a new id starts from a clean state (no stale error from the previous title).
  return <Detail key={id} id={id} routeType={params.type} />
}

function Detail({ id, routeType }) {
  const { media, status, error, retry } = useMediaDetail(id)

  useEffect(() => {
    if (media) document.title = `${displayTitle(media.title)} · ${APP_NAME}`
    return () => {
      document.title = APP_NAME
    }
  }, [media])

  if (status === 'loading') return <StatusMessage kind="loading" />

  if (status === 'error') {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">
          {error.kind === 'not-found' ? 'Título no disponible' : 'No pudimos cargar el título'}
        </h1>
        <StatusMessage kind="error" error={error} onRetry={retry}>
          <Link to="/" className="mt-4 block text-accent underline">
            Volver a Explorar
          </Link>
        </StatusMessage>
      </div>
    )
  }

  // /manga/21 when 21 is an anime: send the person to the right address.
  if (media.type.toLowerCase() !== routeType) return <Navigate replace to={mediaPath(media)} />

  return <MediaDetail media={media} />
}

function MediaDetail({ media }) {
  const { getEntry, saveEntry, deleteEntry } = useLibrary()
  const announce = useAnnounce()
  const libraryHeadingRef = useRef(null)
  const entry = getEntry(media.id)

  const title = displayTitle(media.title)
  const synopsis = stripTags(media.description)
  const paragraphs = synopsis ? synopsis.split(/\n\s*\n/) : []
  const authors = getAuthors(media)
  const relations = (media.relations?.edges ?? []).filter((edge) => isAllowedMedia(edge.node))
  const count = media.type === 'MANGA' ? media.chapters : media.episodes

  const facts = [
    ['Formato', formatLabel(media.format)],
    ['Año', media.startDate?.year],
    [media.type === 'MANGA' ? 'Capítulos' : 'Episodios', count],
    ['Géneros', media.genres?.join(', ')],
    [media.type === 'MANGA' ? 'Autor' : 'Estudio y autor', authors.join(', ')],
  ].filter(([, value]) => value)

  function handleSave(values) {
    saveEntry(media, values)
    announce('Guardado en Mi lista')
  }

  // The "Quitar" button disappears with the entry: move focus to the section heading.
  function handleRemove() {
    deleteEntry(media.id)
    announce('Quitado de Mi lista')
    libraryHeadingRef.current?.focus()
  }

  const cover = media.coverImage?.extraLarge ?? media.coverImage?.large

  return (
    <article className="space-y-10">
      <div className="grid gap-8 md:grid-cols-[minmax(0,260px)_1fr]">
        <div className="mx-auto w-full max-w-[260px]">
          {cover ? (
            <img
              src={cover}
              alt={title}
              width="460"
              height="690"
              fetchPriority="high"
              className="aspect-[2/3] w-full rounded-lg bg-surface-2 object-cover"
            />
          ) : (
            <div className="flex aspect-[2/3] items-center justify-center rounded-lg bg-surface-2 text-muted">
              Sin portada
            </div>
          )}
        </div>

        <div className="space-y-6">
          <header>
            <h1 className="text-3xl font-semibold">{title}</h1>
            {media.title?.native && (
              <p lang="ja" className="mt-1 text-muted">
                {media.title.native}
              </p>
            )}
          </header>

          {facts.length > 0 && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
              {facts.map(([label, value]) => (
                <div key={label} className="contents">
                  <dt className="font-medium text-muted">{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}

          <section aria-labelledby="library-heading" className="rounded-lg border border-border bg-surface p-4">
            <h2 id="library-heading" ref={libraryHeadingRef} tabIndex={-1} className="mb-3 font-semibold">
              Mi lista
            </h2>
            <LibraryControl type={media.type} entry={entry} onSave={handleSave} onRemove={handleRemove} />
          </section>

          <section aria-labelledby="synopsis-heading">
            <h2 id="synopsis-heading" className="mb-2 text-xl font-semibold">
              Sinopsis
            </h2>
            {paragraphs.length > 0 ? (
              paragraphs.map((paragraph, index) => (
                <p key={index} className="mb-3 whitespace-pre-line leading-relaxed">
                  {paragraph}
                </p>
              ))
            ) : (
              <p className="text-muted">Sin sinopsis.</p>
            )}
          </section>
        </div>
      </div>

      {relations.length > 0 && (
        <section aria-labelledby="relations-heading">
          <h2 id="relations-heading" className="mb-4 text-xl font-semibold">
            Relacionados
          </h2>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {relations.map((edge) => (
              <li key={`${edge.relationType}-${edge.node.id}`}>
                <Link to={mediaPath(edge.node)} className="group block">
                  <div className="aspect-[2/3] overflow-hidden rounded-lg bg-surface-2">
                    {edge.node.coverImage?.large && (
                      <img
                        src={edge.node.coverImage.large}
                        alt=""
                        width="230"
                        height="345"
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <p className="mt-2 text-sm font-medium text-accent">{relationLabel(edge.relationType)}</p>
                  <h3 className="line-clamp-2 group-hover:underline">{displayTitle(edge.node.title)}</h3>
                  <p className="text-sm text-muted">{formatLabel(edge.node.format)}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  )
}
