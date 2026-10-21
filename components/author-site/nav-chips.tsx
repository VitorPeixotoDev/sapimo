"use client";

import { Trash2 } from "lucide-react";
import { authorSiteChipHref } from "@/lib/author-site/page-data";
import { cn } from "@/lib/utils";

export function NavChips({
  links,
  isEditing,
  onRemove,
  isItemVisible,
  className,
  itemClassName,
  deleteClassName,
}: {
  links: string[];
  isEditing: boolean;
  onRemove: (index: number) => void;
  isItemVisible?: (label: string) => boolean;
  className?: string;
  itemClassName?: string;
  deleteClassName?: string;
}) {
  return (
    <ul className={className}>
      {links.map((link, index) => {
        if (!isEditing && isItemVisible && !isItemVisible(link)) return null;
        return (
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
        );
      })}
    </ul>
  );
}
