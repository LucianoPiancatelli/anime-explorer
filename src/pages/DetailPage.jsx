import { useRef } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import MediaBelt from '../components/MediaBelt.jsx'
import Plate from '../components/Plate.jsx'
import StatusMessage from '../components/StatusMessage.jsx'
import StatusPicker from '../components/StatusPicker.jsx'
import Trailer from '../components/Trailer.jsx'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'
import { useLibrary } from '../hooks/useLibrary.js'
import { useMediaDetail } from '../hooks/useMediaDetail.js'
import { useAnnounce } from '../layouts/announce.js'
import {
  displayTitle,
  formatLabel,
  genreLabel,
  getAuthors,
  getTrailer,
  isAllowedMedia,
  mediaPath,
  parseMediaId,
  relationLabel,
  stripTags,
} from '../lib/media.js'
import NotFoundPage from './NotFoundPage.jsx'

const ROUTE_TYPES = ['anime', 'manga']

export default function DetailPage() {
  const params = useParams()
  const id = parseMediaId(params.id)

  if (!ROUTE_TYPES.includes(params.type) || id === null) return <NotFoundPage />
  // key: a new id starts from a clean state (no stale error from the previous title).
  return <Detail key={id} id={id} routeType={params.type} />
}

function Detail({ id, routeType }) {
  const { media, status, error, retry } = useMediaDetail(id)

  useDocumentTitle(media && displayTitle(media.title))

  if (status === 'loading') return <DetailSkeleton />

  if (status === 'error') {
    return (
      <div className="space-y-4">
        <h1 className="font-display text-2xl sm:text-4xl">
          {error.kind === 'not-found' ? 'Título no disponible' : 'No pudimos cargar el título'}
        </h1>
        <StatusMessage kind="error" error={error} onRetry={retry}>
          <Link to="/" className="mt-4 block w-fit font-bold underline">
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

/** An empty plate turning where the cover will land. As tall as the screen, so the footer does not jump. */
function DetailSkeleton() {
  return (
    <div className="min-h-svh">
      <div className="plate-turning plate-loading mx-auto w-60 md:mx-0 md:w-72">
        <Plate>
          <p className="flex h-full items-center justify-center font-bold text-muted">Cargando…</p>
        </Plate>
      </div>
    </div>
  )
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
  const trailer = getTrailer(media)
  const relations = (media.relations?.edges ?? []).filter((edge) => isAllowedMedia(edge.node))
  const relationNotes = Object.fromEntries(
    relations.map(({ relationType, node }) => [
      node.id,
      [relationLabel(relationType), formatLabel(node.format)].filter(Boolean).join(', '),
    ]),
  )
  // A title can be related in two ways: one cover on the belt is enough.
  const relatedMedia = [...new Map(relations.map(({ node }) => [node.id, node])).values()]
  const count = media.type === 'MANGA' ? media.chapters : media.episodes

  const facts = [
    ['Formato', formatLabel(media.format)],
    ['Año', media.startDate?.year],
    [media.type === 'MANGA' ? 'Capítulos' : 'Episodios', count],
    ['Géneros', media.genres?.map(genreLabel).join(', ')],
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
    <article className="space-y-12">
      <div className="grid gap-x-12 gap-y-8 md:grid-cols-[18rem_1fr]">
        <div className="plate-host mx-auto w-60 md:w-full">
          <Plate entry={entry} type={media.type}>
            {cover ? (
              <img
                src={cover}
                alt={`Portada de ${title}`}
                width="460"
                height="690"
                fetchPriority="high"
                className="h-full w-full object-cover"
              />
            ) : (
              <p className="flex h-full items-center justify-center text-muted">Sin portada</p>
            )}
          </Plate>
        </div>

        <div className="space-y-8">
          <header>
            <h1 className="text-balance font-display text-3xl leading-tight sm:text-5xl">{title}</h1>
            {media.title?.native && media.title.native !== title && (
              <p lang="ja" className="mt-3 font-ja text-xl font-bold text-muted sm:text-2xl">
                {media.title.native}
              </p>
            )}
          </header>

          <section aria-labelledby="library-heading">
            <h2 id="library-heading" ref={libraryHeadingRef} tabIndex={-1} className="mb-3 w-fit text-xl font-bold">
              {entry ? 'En tu lista' : 'Agregar a tu lista'}
            </h2>
            <StatusPicker type={media.type} entry={entry} onSave={handleSave} onRemove={handleRemove} />
          </section>

          {facts.length > 0 && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-t-2 border-ink pt-5">
              {facts.map(([label, value]) => (
                <div key={label} className="contents">
                  <dt className="text-muted">{label}</dt>
                  <dd className="font-bold">{value}</dd>
                </div>
              ))}
            </dl>
          )}

          {trailer && <Trailer trailer={trailer} title={title} />}

          <section aria-labelledby="synopsis-heading" className="max-w-prose">
            <h2 id="synopsis-heading" className="mb-2 text-xl font-bold">
              Sinopsis
            </h2>
            {paragraphs.length > 0 ? (
              <>
                <p className="mb-3 text-sm text-muted">AniList solo la tiene en inglés.</p>
                <div lang="en" className="space-y-3 leading-relaxed">
                  {paragraphs.map((paragraph, index) => (
                    <p key={index} className="whitespace-pre-line">
                      {paragraph}
                    </p>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-muted">AniList todavía no tiene una sinopsis de este título.</p>
            )}
          </section>
        </div>
      </div>

      {relations.length > 0 && (
        <section aria-labelledby="relations-heading">
          <MediaBelt
            id={`relations-${media.id}`}
            heading={
              <h2 id="relations-heading" className="font-display text-xl sm:text-3xl">
                Relacionados
              </h2>
            }
            items={relatedMedia}
            notes={relationNotes}
          />
        </section>
      )}
    </article>
  )
}
