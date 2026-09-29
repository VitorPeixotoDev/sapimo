const BOOK_THUMBS = [
  "/books_tambs/0188089fbdaa3848e9b73ba2be1bc327.jpg",
  "/books_tambs/05f50fe8e5aa4175c44a99f669b1282c.jpg",
  "/books_tambs/06f13cf2c5d0265ab8acb84e87d78bc7.jpg",
  "/books_tambs/1e3bf426c581812db3fa4e53ee4bb392.jpg",
  "/books_tambs/47d72a2a7265eae638b92f7d32dff9a8.jpg",
  "/books_tambs/48b84f63c8d8f8634d6df91d4a2c4489.jpg",
  "/books_tambs/4c071271d3acf4de96088a875fcecb5c.jpg",
  "/books_tambs/4c5bc678a6e590733ca831591c14ec62.jpg",
  "/books_tambs/51ae45bda5746761c7882a660065c1d5.jpg",
  "/books_tambs/6436aa7cde9187a0c9569728816715a8.jpg",
  "/books_tambs/66e1c5963b1ceceff956efd01f2ba61f.jpg",
  "/books_tambs/6f0d6222ce619cef0105f22a478ab4bd.jpg",
  "/books_tambs/b67a15d4534fee6d094b21af2155b924.jpg",
  "/books_tambs/bb79afca25a139155ce4416ceeeed0f1.jpg",
  "/books_tambs/bcfcb4f2555076aac4c501c6d0bcd7c1.jpg",
  "/books_tambs/bddc2982535f6a6325039fe743bd8aee.jpg",
  "/books_tambs/c2c2af66431d66aeeb8e30ad85fe9e19.jpg",
  "/books_tambs/cb2ab3332b81f426dc201052eee0a7d3.jpg",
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
