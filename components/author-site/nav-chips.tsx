"use client";

import { Trash2 } from "lucide-react";
import { authorSiteChipHref } from "@/lib/author-site/page-data";
import { cn } from "@/lib/utils";

export function NavChips({
  links,
  isEditing,
  onRemove,
  className,
  itemClassName,
  deleteClassName,
}: {
  links: string[];
  isEditing: boolean;
  onRemove: (index: number) => void;
  className?: string;
  itemClassName?: string;
  deleteClassName?: string;
}) {
  return (
    <ul className={className}>
      {links.map((link, index) => (
        <li key={`${link}-${index}`} className="flex items-center gap-1">
          <a
            href={authorSiteChipHref(link)}
            className={cn("transition", itemClassName)}
          >
            {link}
          </a>
          {isEditing && links.length > 1 ? (
            <button
              type="button"
              aria-label={`Remover ${link}`}
              onClick={() => onRemove(index)}
              className={deleteClassName}
            >
              <Trash2 className="size-3" />
            </button>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
