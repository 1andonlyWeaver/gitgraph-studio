import type { ReactElement } from "react"
import { render, type RenderOptions } from "@testing-library/react"
import { TooltipProvider } from "@/components/ui/tooltip"

/**
 * Renders `ui` wrapped in a `TooltipProvider`. Components that render an
 * `IconButton` (which wraps its `Button` in a `Tooltip`) throw when mounted
 * outside a provider, so tests that render those components in isolation
 * (rather than through `App`, which already provides one) need this helper.
 */
export function renderWithTooltip(ui: ReactElement, options?: RenderOptions) {
  return render(ui, { wrapper: TooltipProvider, ...options })
}
