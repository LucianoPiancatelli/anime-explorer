export const SEARCH_QUERY = `
  query Search(
    $page: Int
    $perPage: Int
    $search: String
    $type: MediaType
    $genre: String
    $format: MediaFormat
    $startDate_greater: FuzzyDateInt
    $startDate_lesser: FuzzyDateInt
    $sort: [MediaSort]
    $isAdult: Boolean
    $genre_not_in: [String]
  ) {
    Page(page: $page, perPage: $perPage) {
      pageInfo {
        hasNextPage
      }
      media(
        search: $search
        type: $type
        genre: $genre
        format: $format
        startDate_greater: $startDate_greater
        startDate_lesser: $startDate_lesser
        sort: $sort
        isAdult: $isAdult
        genre_not_in: $genre_not_in
      ) {
        id
        type
        format
        title {
          english
          romaji
        }
        coverImage {
          large
        }
        startDate {
          year
        }
        genres
        isAdult
      }
    }
  }
`

export const DETAIL_QUERY = `
  query Detail($id: Int) {
    Media(id: $id) {
      id
      type
      format
      status
      episodes
      chapters
      title {
        english
        romaji
        native
      }
      coverImage {
        extraLarge
        large
      }
      bannerImage
      trailer {
        id
        site
        thumbnail
      }
      description(asHtml: false)
      startDate {
        year
      }
      genres
      isAdult
      studios(isMain: true) {
        nodes {
          name
        }
      }
      staff(perPage: 25, sort: [RELEVANCE, ID]) {
        edges {
          role
          node {
            name {
              full
            }
          }
        }
      }
      relations {
        edges {
          relationType(version: 2)
          node {
            id
            type
            format
            title {
              english
              romaji
            }
            coverImage {
              large
            }
            genres
            isAdult
          }
        }
      }
    }
  }
`

export const GENRES_QUERY = `
  query Genres {
    GenreCollection
  }
`
