import { MagniferLinear } from "solar-icon-set";

import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { USER_FILTERS, type UserFilterValue } from "@/lib/admin-filters";

export type { UserFilterValue };

type AdminUserFiltersProps = {
  query: string;
  onQueryChange: (value: string) => void;
  filter: UserFilterValue;
  onFilterChange: (value: UserFilterValue) => void;
};

export function AdminUserFilters({ query, onQueryChange, filter, onFilterChange }: AdminUserFiltersProps) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <div className="relative flex-1">
        <MagniferLinear size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Name, @username or exact email"
          aria-label="Search people"
          className="pl-10"
        />
      </div>
      <Select value={filter} onValueChange={(value) => onFilterChange(value as UserFilterValue)}>
        <SelectTrigger className="sm:w-48" aria-label="Filter people">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {USER_FILTERS.map((f) => (
            <SelectItem key={f.value} value={f.value}>
              {f.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
