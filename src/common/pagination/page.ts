/** Listado normalizado que ven los MFE. */
export interface Page<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/** Forma paginada del core. */
export interface CorePage<T> {
  data: T[];
  pagination: { total: number; page: number; pageSize: number; totalPages: number };
}

export function toPage<T, R>({ data, pagination }: CorePage<T>, map: (item: T) => R): Page<R> {
  const { total, page, pageSize, totalPages } = pagination;
  return { data: data.map((item) => map(item)), total, page, pageSize, totalPages };
}

/** `-campo` → `campo:desc`; `campo` → `campo:asc`. */
export function toOrderBy(sort: string | undefined): string | undefined {
  if (!sort) return undefined;
  return sort.startsWith('-') ? `${sort.slice(1)}:desc` : `${sort}:asc`;
}
