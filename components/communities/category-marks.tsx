export function CategoryMarks({
  categories,
}: {
  categories: { id: string; label: string }[];
}) {
  if (categories.length === 0) return null;

  return (
    <ul className="mt-3 flex flex-wrap gap-1.5">
      {categories.map((category) => (
        <li
          key={category.id}
          className="rounded-full bg-ink/5 px-2.5 py-1 text-[11px] font-medium text-ink/70"
        >
          {category.label}
        </li>
      ))}
    </ul>
  );
}
