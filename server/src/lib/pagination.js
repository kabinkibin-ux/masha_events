export function parsePagination(query) {
  const page = Math.max(1, Math.min(100000, Number.parseInt(query.page, 10) || 1))
  const limit = Math.max(1, Math.min(100, Number.parseInt(query.limit, 10) || 20))
  return { page, limit, skip: (page - 1) * limit }
}

export function listEnvelope(data, page, limit, total, paginatedItems = false) {
  const pages = Math.ceil(total / limit)
  if (paginatedItems) return { data: { items: data, page, limit, total, pages, totalPages: pages } }
  return { data, pagination: { page, limit, total, pages, totalPages: pages } }
}
