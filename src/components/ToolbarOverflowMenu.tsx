import { Columns2, FilePlus2, MoreHorizontal, Moon, Rows2, Sun } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { Theme } from "@/lib/theme"
import type { Orientation } from "@/model/types"

interface Props {
  orientation: Orientation
  theme: Theme
  onTranspose: () => void
  onToggleTheme: () => void
  onNewGraph: () => void
}

/** Mobile-only "⋯ More" menu holding the toolbar actions that don't earn a
 * permanent slot on a phone-width bar (transpose, theme, new graph). Desktop
 * shows these inline instead — see Toolbar. */
export function ToolbarOverflowMenu({
  orientation,
  theme,
  onTranspose,
  onToggleTheme,
  onNewGraph,
}: Props) {
  const nextOrientation = orientation === "vertical" ? "horizontal" : "vertical"

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="More actions" className="size-11">
          <MoreHorizontal className="size-5" />
        </Button>
      </DropdownMenuTrigger>
      {/* No onCloseAutoFocus override: none of these items open a dialog, so let
          Radix restore focus to the trigger when the menu closes. */}
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuItem onSelect={onTranspose}>
          {orientation === "vertical" ? <Columns2 className="size-4" /> : <Rows2 className="size-4" />}
          Transpose to {nextOrientation}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onToggleTheme}>
          {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
          {theme === "dark" ? "Light theme" : "Dark theme"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onNewGraph}>
          <FilePlus2 className="size-4" />
          New graph
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
