import { List, type LucideIcon, Pilcrow, Type } from "lucide-react";

import type { ColumnType } from "@/api/generated/models";

export type FieldTypeInfo = {
  label: string;
  /** One line, so anyone can tell what the type does. */
  description: string;
  icon: LucideIcon;
};

/** The field types a column can have, in menu order. */
export const COLUMN_TYPES: Record<ColumnType, FieldTypeInfo> = {
  text: { label: "Text", description: "Plain text, one or more lines", icon: Type },
  rich_text: { label: "Rich text", description: "Formatted text with lists, bold and code", icon: Pilcrow },
  list: {
    label: "List",
    description: "Picked from a list: your own values, the sources or another column",
    icon: List,
  },
};
