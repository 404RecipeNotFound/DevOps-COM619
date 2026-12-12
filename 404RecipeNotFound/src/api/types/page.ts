//A Spring Data Page, as returned by the list endpoints that take `page` and `size` (zero-based), e.g.
//GET /api/v1/guest/tiles and GET /api/v1/recipe/me.
//Spring can send it in either of two shapes depending on its page serialisation mode: flat
//({ content, totalPages, number, last, ... }) or nested ({ content, page: { number, totalPages, ... } }).
//Read it through isLastPage() rather than picking fields directly, so either works.
export interface PageDto<T> {
  content: T[]
  //flat (PageImpl) shape
  number?: number
  size?: number
  totalElements?: number
  totalPages?: number
  last?: boolean
  //nested (PagedModel) shape
  page?: {
    number: number
    size: number
    totalElements: number
    totalPages: number
  }
}

//whether there are no pages after this one
export const isLastPage = (page: PageDto<unknown>): boolean => {
  if (typeof page.last === 'boolean') return page.last
  const meta = page.page ?? page
  if (typeof meta.number === 'number' && typeof meta.totalPages === 'number') {
    return meta.number + 1 >= meta.totalPages
  }
  //no paging details at all: treat what came back as everything
  return true
}
