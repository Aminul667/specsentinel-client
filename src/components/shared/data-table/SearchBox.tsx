import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";

type SearchBoxProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  /** For screen readers, e.g. "Search projects". */
  label: string;
};

/** The search field above a table, with its magnifier icon. */
export function SearchBox({ value, onChange, placeholder, label }: SearchBoxProps) {
  return (
    <div className="relative w-full sm:max-w-sm">
      <Search
        className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <Input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="pl-8"
      />
    </div>
  );
}
