import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { DeleteConfirmDialog } from "./DeleteConfirmDialog"

function setup(overrides: Partial<React.ComponentProps<typeof DeleteConfirmDialog>> = {}) {
  const onConfirm = vi.fn()
  const onOpenChange = vi.fn()
  render(
    <DeleteConfirmDialog
      open
      onOpenChange={onOpenChange}
      count={1}
      target="commit"
      onConfirm={onConfirm}
      {...overrides}
    />,
  )
  return { onConfirm, onOpenChange }
}

describe("DeleteConfirmDialog", () => {
  it("describes deleting a single commit", () => {
    setup({ count: 1, target: "commit" })
    expect(screen.getByText(/delete this commit\?/i)).toBeInTheDocument()
    expect(screen.getByText(/this will remove 1 commit\./i)).toBeInTheDocument()
  })

  it("describes deleting a branch with a commit count", () => {
    setup({ count: 3, target: "branch" })
    expect(screen.getByText(/delete this branch\?/i)).toBeInTheDocument()
    expect(screen.getByText(/this will remove 3 commits\./i)).toBeInTheDocument()
  })

  it("shows Cancel and a destructive Delete button", () => {
    setup()
    expect(screen.getByRole("button", { name: /cancel/i })).toBeInTheDocument()
    const deleteButton = screen.getByRole("button", { name: /^delete$/i })
    expect(deleteButton).toHaveAttribute("data-variant", "destructive")
  })

  it("cancel closes without confirming", async () => {
    const { onConfirm, onOpenChange } = setup()
    await userEvent.click(screen.getByRole("button", { name: /cancel/i }))
    expect(onConfirm).not.toHaveBeenCalled()
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("confirms and closes on Delete", async () => {
    const { onConfirm, onOpenChange } = setup()
    await userEvent.click(screen.getByRole("button", { name: /^delete$/i }))
    expect(onConfirm).toHaveBeenCalledOnce()
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
