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
import { Textarea } from "@/components/ui/textarea"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialMessage: string
  initialTag: string
  initialBody: string
  onEdit: (message: string, tag: string, body: string) => void
}

export function EditCommitDialog({
  open,
  onOpenChange,
  initialMessage,
  initialTag,
  initialBody,
  onEdit,
}: Props) {
  const [message, setMessage] = useState(initialMessage)
  const [tag, setTag] = useState(initialTag)
  const [body, setBody] = useState(initialBody)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setMessage(initialMessage)
      setTag(initialTag)
      setBody(initialBody)
      setError(null)
    }
  }, [open, initialMessage, initialTag, initialBody])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!message.trim()) {
      setError("required")
      return
    }
    onEdit(message.trim(), tag.trim(), body.trim())
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Edit commit message</DialogTitle>
          </DialogHeader>

          <div className="space-y-1">
            <Label htmlFor="editCommitMessage">Commit message</Label>
            <Input
              id="editCommitMessage"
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

          <div className="space-y-1">
            <Label htmlFor="editCommitTag">Tag</Label>
            <Input
              id="editCommitTag"
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              placeholder="e.g. v1.0"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="editCommitBody">Annotation</Label>
            <Textarea
              id="editCommitBody"
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">Edit commit</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
