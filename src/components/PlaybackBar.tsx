import { ChevronLeft, ChevronRight, SkipBack, X } from "lucide-react"
import { Button } from "@/components/ui/button"

interface Props {
  step: number
  total: number
  canPrev: boolean
  canNext: boolean
  onRestart: () => void
  onPrev: () => void
  onNext: () => void
  onExit: () => void
}

/** Playback transport, shown in place of the editing action bar while presenting.
 *  Manual only (no auto-play): restart · prev · counter · next · exit. Keyboard
 *  control lives in App so a presentation remote can drive it. */
export function PlaybackBar({ step, total, canPrev, canNext, onRestart, onPrev, onNext, onExit }: Props) {
  return (
    <div
      role="group"
      aria-label="Playback controls"
      className="animate-rise flex h-16 shrink-0 items-center justify-center gap-1 border-t bg-muted px-4"
    >
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Restart from first commit"
        onClick={onRestart}
        disabled={!canPrev}
        className="max-sm:size-11"
      >
        <SkipBack className="size-4" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Previous commit"
        onClick={onPrev}
        disabled={!canPrev}
        className="max-sm:size-11"
      >
        <ChevronLeft className="size-5" />
      </Button>
      <span
        aria-live="polite"
        className="min-w-[5ch] px-2 text-center text-sm font-medium tabular-nums text-muted-foreground"
      >
        {step} / {total}
      </span>
      <Button
        type="button"
        variant="default"
        size="icon-sm"
        aria-label="Next commit"
        onClick={onNext}
        disabled={!canNext}
        className="max-sm:size-11"
      >
        <ChevronRight className="size-5" />
      </Button>
      <span className="mx-1 h-6 w-px bg-border" aria-hidden="true" />
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Exit playback"
        onClick={onExit}
        className="max-sm:size-11"
      >
        <X className="size-4" />
      </Button>
    </div>
  )
}
