export function CommunityView({
  name,
  authorName,
}: {
  name: string;
  authorName: string;
}) {
  return (
    <section className="rounded-[28px] border border-white/60 bg-white/75 p-6 shadow-sm shadow-black/5 md:p-8">
      <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
        Comunidade
      </p>
      <h1 className="mt-2 text-3xl font-medium tracking-tight text-ink md:text-4xl">
        {name}
      </h1>
      <p className="mt-3 max-w-lg text-sm leading-relaxed text-ink/65">
        {authorName} abriu este espaço para autores e leitores.
      </p>
    </section>
  );
}
