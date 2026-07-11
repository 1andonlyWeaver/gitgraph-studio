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

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  branchName: string
  onAdd: (message: string) => void
}

export function AddCommitDialog({ open, onOpenChange, branchName, onAdd }: Props) {
  const [message, setMessage] = useState("")
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setMessage("")
      setError(null)
    }
  }, [open])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!message.trim()) {
      setError("required")
      return
    }
    onAdd(message.trim())
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              Add commit to branch
              <code className="rounded bg-emerald-100 px-2 py-0.5 text-emerald-900">
                {branchName}
              </code>
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-1">
            <Label htmlFor="commitMessage">Commit message</Label>
            <Input
              id="commitMessage"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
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
            <Button type="submit">Create commit</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
