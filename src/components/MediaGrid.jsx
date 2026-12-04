import { useLibrary } from '../hooks/useLibrary.js'
import MediaCard from './MediaCard.jsx'

export default function MediaGrid({ items }) {
  const { library } = useLibrary()

  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {items.map((media) => (
        <li key={media.id}>
          <MediaCard media={media} libraryEntry={library[media.id]} />
        </li>
      ))}
    </ul>
  )
}
