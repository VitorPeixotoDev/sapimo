const BOOK_THUMBS = [
  "/books_tambs/05f50fe8e5aa4175c44a99f669b1282c.jpg",
  "/books_tambs/48b84f63c8d8f8634d6df91d4a2c4489.jpg",
  "/books_tambs/4c071271d3acf4de96088a875fcecb5c.jpg",
  "/books_tambs/4c5bc678a6e590733ca831591c14ec62.jpg",
  "/books_tambs/6436aa7cde9187a0c9569728816715a8.jpg",
  "/books_tambs/66e1c5963b1ceceff956efd01f2ba61f.jpg",
  "/books_tambs/e816accc36b239418fee9dd6db03d18a.jpg",
  "/books_tambs/ea7f7cb50390ec8d1e13710b98250c56.jpg",
  "/books_tambs/efd90492f4cda9ea1c11032d3de9ed93.jpg",
  "/books_tambs/fed838d49b18c488791bfc4eedf7c728.jpg",
] as const;

export function bookThumbSrc(id: string) {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return BOOK_THUMBS[hash % BOOK_THUMBS.length] ?? BOOK_THUMBS[0];
}
