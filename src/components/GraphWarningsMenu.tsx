import { ShieldAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { WARNING_TYPES, type WarningType } from "@/model/analysis"

const TYPE_LABELS: Record<WarningType, string> = {
  "potential-conflict": "Potential conflict",
  "stale-merge": "Stale merge",
  "redundant-merge": "Redundant merge",
  "criss-cross": "Criss-cross merge",
  "tangled-merge": "Tangled merge",
  "multi-target-merge": "Merged into multiple branches",
  "unmerged-branch": "Unmerged branch",
  "branch-drift": "Branch drift",
  "duplicate-tag": "Duplicate tag",
}

interface Props {
  enabled: boolean
  enabledTypes: Set<WarningType>
  totalCount: number
  onToggleEnabled: (value: boolean) => void
  onToggleType: (type: WarningType, value: boolean) => void
}

export function GraphWarningsMenu({ enabled, enabledTypes, totalCount, onToggleEnabled, onToggleType }: Props) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Graph warnings" className="relative max-sm:size-11">
          <ShieldAlert className="size-4" />
          {enabled && totalCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-amber-500 px-1 text-[9px] font-bold text-white">
              {totalCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuCheckboxItem
          checked={enabled}
          onCheckedChange={(v) => onToggleEnabled(!!v)}
          onSelect={(e) => e.preventDefault()}
        >
          Show graph warnings
        </DropdownMenuCheckboxItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Warning types</DropdownMenuLabel>
        {WARNING_TYPES.map((t) => (
          <DropdownMenuCheckboxItem
            key={t}
            checked={enabledTypes.has(t)}
            disabled={!enabled}
            onCheckedChange={(v) => onToggleType(t, !!v)}
            onSelect={(e) => e.preventDefault()}
          >
            {TYPE_LABELS[t]}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
