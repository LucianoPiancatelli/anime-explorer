import { useId } from 'react'
import { FORMATS_BY_TYPE } from '../lib/media.js'

const MIN_YEAR = 1940
const fieldClass =
  'w-full rounded-md border border-border bg-surface px-3 py-2 text-text placeholder:text-muted focus-visible:border-accent'

function years() {
  const list = []
  for (let year = new Date().getFullYear() + 1; year >= MIN_YEAR; year -= 1) list.push(year)
  return list
}

/**
 * Controlled by the Explore page: `text` is the live input (debounced upstream),
 * every other field comes from the URL and changes it immediately.
 */
export default function SearchForm({ text, onTextChange, filters, genres, onFilterChange }) {
  const id = useId()
  const typeLabel = filters.type === 'MANGA' ? 'manga' : 'anime'

  return (
    <form role="search" onSubmit={(event) => event.preventDefault()} className="space-y-4">
      <div>
        <label htmlFor={`${id}-q`} className="mb-1 block font-medium">
          Buscar {typeLabel}
        </label>
        <input
          id={`${id}-q`}
          type="search"
          value={text}
          onChange={(event) => onTextChange(event.target.value)}
          placeholder="Por ejemplo: Frieren"
          autoComplete="off"
          className={fieldClass}
        />
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <fieldset className="col-span-2 md:col-span-1">
          <legend className="mb-1 font-medium">Tipo</legend>
          <div className="flex gap-2">
            {[
              ['ANIME', 'Anime'],
              ['MANGA', 'Manga'],
            ].map(([value, label]) => (
              <label
                key={value}
                className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-md border border-border bg-surface px-3 py-2 has-[:checked]:border-accent has-[:checked]:bg-surface-2 has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-accent"
              >
                <input
                  type="radio"
                  name={`${id}-type`}
                  value={value}
                  checked={filters.type === value}
                  onChange={() => onFilterChange({ type: value, format: null })}
                  className="accent-[var(--color-accent)]"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        {/* Always rendered (disabled until the list arrives) so the layout does not jump. */}
        <div>
          <label htmlFor={`${id}-genre`} className="mb-1 block font-medium">
            Género
          </label>
          <select
            id={`${id}-genre`}
            value={filters.genre ?? ''}
            onChange={(event) => onFilterChange({ genre: event.target.value || null })}
            disabled={genres.length === 0 && !filters.genre}
            className={`${fieldClass} disabled:opacity-60`}
          >
            <option value="">Todos</option>
            {(genres.length > 0 ? genres : [filters.genre].filter(Boolean)).map((genre) => (
              <option key={genre} value={genre}>
                {genre}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={`${id}-format`} className="mb-1 block font-medium">
            Formato
          </label>
          <select
            id={`${id}-format`}
            value={filters.format ?? ''}
            onChange={(event) => onFilterChange({ format: event.target.value || null })}
            className={fieldClass}
          >
            <option value="">Todos</option>
            {FORMATS_BY_TYPE[filters.type].map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={`${id}-year`} className="mb-1 block font-medium">
            Año
          </label>
          <select
            id={`${id}-year`}
            value={filters.year ?? ''}
            onChange={(event) => onFilterChange({ year: event.target.value ? Number(event.target.value) : null })}
            className={fieldClass}
          >
            <option value="">Cualquiera</option>
            {years().map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </div>
      </div>
    </form>
  )
}
