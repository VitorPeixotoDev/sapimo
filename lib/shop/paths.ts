export function shopCoverSrc(bookId: string, updatedAt: string) {
  return `/api/loja/capa/${bookId}?v=${new Date(updatedAt).getTime()}`;
}

export function shopBookHref(bookId: string) {
  return `/livro/${bookId}`;
}
