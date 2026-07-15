import { useEffect, useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { isValidColor, parseColor } from "@/lib/color"
import { BRANCH_COLOR_PRESETS } from "@/lib/palette"
import { cn } from "@/lib/utils"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  branchName: string
  /** The current explicit override, or undefined when the branch uses its auto color. */
  currentColor?: string
  /** The computed "auto" lineage color — the baseline shown when there is no override. */
  defaultColor: string
  /** color === undefined clears the override (reset to auto). */
  onApply: (color?: string) => void
}

export function BranchColorDialog({
  open,
  onOpenChange,
  branchName,
  currentColor,
  defaultColor,
  onApply,
}: Props) {
  const [value, setValue] = useState(currentColor ?? defaultColor)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setValue(currentColor ?? defaultColor)
      setError(null)
    }
  }, [open, currentColor, defaultColor])

  // The native <input type="color"> is hex-only; fall back to the auto color while
  // the text field holds an unparseable value so the swatch stays valid.
  const parsed = parseColor(value)
  const swatch = parsed ?? defaultColor

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const color = parseColor(value)
    if (color === null) {
      setError("Enter a valid hex (#rrggbb) or rgb(r, g, b) color")
      return
    }
    onApply(color)
    onOpenChange(false)
  }

  const handleReset = () => {
    onApply(undefined)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Branch color — {branchName}</DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-6 gap-1.5">
            {BRANCH_COLOR_PRESETS.map((preset) => {
              const isSelected = parsed === preset
              return (
                <button
                  key={preset}
                  type="button"
                  aria-label={`Use ${preset}`}
                  aria-pressed={isSelected}
                  onClick={() => {
                    setValue(preset)
                    setError(null)
                  }}
                  className={cn(
                    "h-7 rounded-md border",
                    isSelected && "ring-2 ring-ring ring-offset-1 ring-offset-background",
                  )}
                  style={{ backgroundColor: preset }}
                />
              )
            })}
          </div>

          <div className="flex items-center gap-3">
            <input
              type="color"
              aria-label="Color picker"
              value={swatch}
              onChange={(e) => {
                setValue(e.target.value)
                setError(null)
              }}
              className="size-9 shrink-0 cursor-pointer rounded-md border bg-transparent"
            />
            <div className="flex-1 space-y-1">
              <Label htmlFor="branchColorValue">Hex or rgb</Label>
              <Input
                id="branchColorValue"
                value={value}
                aria-invalid={value.trim() !== "" && !isValidColor(value)}
                onChange={(e) => {
                  setValue(e.target.value)
                  setError(null)
                }}
                autoFocus
              />
            </div>
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <DialogFooter className="sm:justify-between">
            <Button type="button" variant="ghost" onClick={handleReset}>
              Reset to auto
            </Button>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit">Apply</Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
