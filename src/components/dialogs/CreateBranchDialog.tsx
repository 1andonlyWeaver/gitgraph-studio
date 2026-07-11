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
import { validateCreateBranch } from "@/model/validation"
import type { CommitNode, CreateBranchErrors, GraphModel } from "@/model/types"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  model: GraphModel
  originCommit: CommitNode
  onCreate: (input: { branchName: string; firstCommitMessage: string }) => void
}

export function CreateBranchDialog({ open, onOpenChange, model, originCommit, onCreate }: Props) {
  const [branchName, setBranchName] = useState("")
  const [firstCommitMessage, setFirstCommitMessage] = useState("create new branch")
  const [errors, setErrors] = useState<CreateBranchErrors | null>(null)

  useEffect(() => {
    if (open) {
      setBranchName("")
      setFirstCommitMessage("create new branch")
      setErrors(null)
    }
  }, [open])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const validation = validateCreateBranch(model, {
      branchName: branchName.trim(),
      fromCommitId: originCommit.id,
      firstCommitMessage: firstCommitMessage.trim(),
    })
    if (validation) {
      setErrors(validation)
      return
    }
    onCreate({ branchName: branchName.trim(), firstCommitMessage: firstCommitMessage.trim() })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Create a branch</DialogTitle>
          </DialogHeader>

          <div className="space-y-1">
            <Label htmlFor="branchName">Branch name</Label>
            <Input
              id="branchName"
              value={branchName}
              onChange={(e) => setBranchName(e.target.value)}
              autoFocus
            />
            {errors?.branchName && (
              <p role="alert" className="text-sm text-destructive">
                {errors.branchName}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <Label>Branching from</Label>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="rounded-md bg-muted px-1.5 py-0.5 font-medium text-foreground">
                {originCommit.branch}
              </span>
              <span className="truncate">{originCommit.subject}</span>
            </p>
          </div>

          <div className="space-y-1">
            <Label htmlFor="firstCommitMessage">First commit message</Label>
            <Input
              id="firstCommitMessage"
              value={firstCommitMessage}
              onChange={(e) => setFirstCommitMessage(e.target.value)}
            />
            {errors?.firstCommitMessage && (
              <p role="alert" className="text-sm text-destructive">
                {errors.firstCommitMessage}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">Create</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
