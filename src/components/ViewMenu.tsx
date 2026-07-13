import { Eye } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { BranchNode } from "@/model/types"

interface Props {
  showNotes: boolean
  showTags: boolean
  branches: BranchNode[]
  hiddenBranches: Set<string>
  branchColors: Map<string, string>
  onToggleNotes: (value: boolean) => void
  onToggleTags: (value: boolean) => void
  onToggleBranch: (name: string, visible: boolean) => void
}

export function ViewMenu({
  showNotes,
  showTags,
  branches,
  hiddenBranches,
  branchColors,
  onToggleNotes,
  onToggleTags,
  onToggleBranch,
}: Props) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="View options"
          className="max-sm:size-11"
        >
          <Eye className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-[70vh] w-56 overflow-y-auto">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          Annotations
        </DropdownMenuLabel>
        <DropdownMenuCheckboxItem
          checked={showNotes}
          onCheckedChange={(v) => onToggleNotes(!!v)}
          onSelect={(e) => e.preventDefault()}
        >
          Show notes
        </DropdownMenuCheckboxItem>
        <DropdownMenuCheckboxItem
          checked={showTags}
          onCheckedChange={(v) => onToggleTags(!!v)}
          onSelect={(e) => e.preventDefault()}
        >
          Show tags
        </DropdownMenuCheckboxItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          Branches
        </DropdownMenuLabel>
        {branches.map((b) => (
          <DropdownMenuCheckboxItem
            key={b.name}
            checked={!hiddenBranches.has(b.name)}
            disabled={b.from === undefined}
            onCheckedChange={(v) => onToggleBranch(b.name, !!v)}
            onSelect={(e) => e.preventDefault()}
          >
            <span
              className="mr-2 inline-block size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: branchColors.get(b.name) ?? "#718096" }}
              aria-hidden="true"
            />
            {b.name}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
