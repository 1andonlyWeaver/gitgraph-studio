import { useEffect, useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  originBranch: string
  targetOptions: string[]
  onMerge: (targetBranch: string) => void
}

export function MergeBranchDialog({
  open,
  onOpenChange,
  originBranch,
  targetOptions,
  onMerge,
}: Props) {
  const [target, setTarget] = useState(() => targetOptions[0] ?? "")

  useEffect(() => {
    if (open) setTarget(targetOptions[0] ?? "")
  }, [open, targetOptions])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!target) return
    onMerge(target)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              Merge branch
              <code className="rounded bg-emerald-100 px-2 py-0.5 text-emerald-900">
                {originBranch}
              </code>
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-1">
            <Label htmlFor="targetBranch">Target branch</Label>
            <select
              id="targetBranch"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
            >
              {targetOptions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <p className="text-sm text-muted-foreground">
            Will merge <code className="text-emerald-700">{originBranch}</code> into{" "}
            <code className="text-blue-700">{target}</code>
          </p>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">Merge</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
