import { Minus, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"

interface Props {
  zoom: number
  min: number
  max: number
  onZoomIn: () => void
  onZoomOut: () => void
  onReset: () => void
}

/** Mobile-only zoom cluster pinned to the bottom-left of the canvas viewport.
 * Pinch-to-zoom (native) and one-finger pan (native overflow scroll) still work;
 * these give an explicit, discoverable control and a live zoom readout. Hidden at
 * `sm:` and up, where the desktop canvas stays zoom-free. */
export function CanvasZoomControls({ zoom, min, max, onZoomIn, onZoomOut, onReset }: Props) {
  return (
    <div className="absolute bottom-4 left-4 z-10 flex w-11 flex-col overflow-hidden rounded-xl border bg-card/90 shadow-md backdrop-blur max-sm:bottom-3 max-sm:left-3 sm:hidden">
      <Button
        type="button"
        variant="ghost"
        aria-label="Zoom in"
        onClick={onZoomIn}
        disabled={zoom >= max}
        className="h-11 w-full rounded-none"
      >
        <Plus className="size-5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        // Fold the live value into the accessible name — an aria-label would
        // otherwise mask the visible "%" text from screen readers.
        aria-label={`Reset zoom, currently ${Math.round(zoom * 100)}%`}
        onClick={onReset}
        className="h-8 w-full rounded-none border-y text-[11px] font-medium tabular-nums"
      >
        {Math.round(zoom * 100)}%
      </Button>
      <Button
        type="button"
        variant="ghost"
        aria-label="Zoom out"
        onClick={onZoomOut}
        disabled={zoom <= min}
        className="h-11 w-full rounded-none"
      >
        <Minus className="size-5" />
      </Button>
    </div>
  )
}
