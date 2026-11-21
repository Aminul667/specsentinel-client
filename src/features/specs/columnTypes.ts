import { CircleDot, type LucideIcon, Pilcrow, Type } from "lucide-react";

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
  status: { label: "Status", description: "One value from a fixed list you set", icon: CircleDot },
};
