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
import { validateRenameBranch } from "@/model/validation"
import type { GraphModel } from "@/model/types"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  model: GraphModel
  currentName: string
  onRename: (newName: string) => void
}

export function RenameBranchDialog({ open, onOpenChange, model, currentName, onRename }: Props) {
  const [name, setName] = useState(currentName)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setName(currentName)
      setError(null)
    }
  }, [open, currentName])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const err = validateRenameBranch(model, currentName, name)
    if (err) {
      setError(err)
      return
    }
    onRename(name.trim())
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Rename branch</DialogTitle>
          </DialogHeader>

          <div className="space-y-1">
            <Label htmlFor="renameBranchName">Branch name</Label>
            <Input
              id="renameBranchName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">Rename</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
