export default function AuthorSiteLoading() {
  return (
    <div
      aria-busy
      aria-label="Carregando"
      className="min-h-dvh bg-[#f4f1e1]"
    >
      <div className="h-14 border-b border-black/10 bg-white/80" />
      <div className="h-56 bg-[#1c1917]" />
    </div>
  );
}
