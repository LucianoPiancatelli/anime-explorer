import { useId, useState } from 'react'
import { FORMATS_BY_TYPE, genreLabel } from '../lib/media.js'

const MIN_YEAR = 1940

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
  const [isOpen, setIsOpen] = useState(false)
  const typeLabel = filters.type === 'MANGA' ? 'manga' : 'anime'
  const activeCount = [filters.genre, filters.format, filters.year].filter(Boolean).length
  // Until AniList's list arrives, the select still has to show the genre from the URL.
  const genreOptions = genres.length > 0 ? genres : [filters.genre].filter(Boolean)

  return (
    <form role="search" onSubmit={(event) => event.preventDefault()} className="grid grid-cols-[1fr_auto] gap-3 sm:gap-4">
      <div className="col-span-2 sm:order-2 sm:col-span-1 sm:col-start-1 sm:row-start-1">
        <label htmlFor={`${id}-q`} className="sr-only">
          Buscar {typeLabel}
        </label>
        <input
          id={`${id}-q`}
          type="search"
          value={text}
          onChange={(event) => onTextChange(event.target.value)}
          placeholder="Título, por ejemplo Frieren"
          autoComplete="off"
          className="field min-h-13 px-4 text-lg placeholder:text-muted"
        />
      </div>

      <fieldset className="sm:order-1 sm:col-start-2 sm:row-start-1">
        <legend className="sr-only">Tipo</legend>
        <div className="flex h-11 w-fit overflow-hidden rounded-full border-2 border-ink bg-paper has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-ink sm:h-13">
          {[
            ['ANIME', 'Anime'],
            ['MANGA', 'Manga'],
          ].map(([value, label]) => (
            <label
              key={value}
              className="flex cursor-pointer items-center px-5 font-bold has-[:checked]:bg-ink has-[:checked]:text-paper"
            >
              <input
                type="radio"
                name={`${id}-type`}
                value={value}
                checked={filters.type === value}
                onChange={() => onFilterChange({ type: value, format: null })}
                className="sr-only"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={`${id}-filters`}
        onClick={() => setIsOpen(!isOpen)}
        className="button sm:hidden"
      >
        Filtros{activeCount > 0 && ` (${activeCount})`}
      </button>

      <div
        id={`${id}-filters`}
        className={`${isOpen ? 'grid' : 'hidden'} col-span-2 gap-3 sm:order-3 sm:grid sm:grid-cols-3 sm:gap-4`}
      >
        {/* Always rendered (disabled until the list arrives) so the layout does not jump. */}
        <Select
          id={`${id}-genre`}
          label="Género"
          emptyLabel="Todos"
          value={filters.genre}
          onChange={(value) => onFilterChange({ genre: value })}
          disabled={genreOptions.length === 0}
          options={genreOptions.map((genre) => ({ value: genre, label: genreLabel(genre) }))}
        />
        <Select
          id={`${id}-format`}
          label="Formato"
          emptyLabel="Todos"
          value={filters.format}
          onChange={(value) => onFilterChange({ format: value })}
          options={FORMATS_BY_TYPE[filters.type]}
        />
        <Select
          id={`${id}-year`}
          label="Año"
          emptyLabel="Cualquiera"
          value={filters.year}
          onChange={(value) => onFilterChange({ year: value && Number(value) })}
          options={years().map((year) => ({ value: year, label: year }))}
        />
      </div>
    </form>
  )
}

function Select({ id, label, emptyLabel, value, onChange, options, disabled }) {
  return (
    <div className="flex items-center gap-3">
      <label htmlFor={id} className="w-18 shrink-0 font-bold sm:w-auto">
        {label}
      </label>
      <select
        id={id}
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value || null)}
        disabled={disabled}
        className="field"
      >
        <option value="">{emptyLabel}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}
