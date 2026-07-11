import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { createBranch, createInitialModel } from "@/model/operations"
import { RenameBranchDialog } from "./RenameBranchDialog"

const model = createBranch(createInitialModel(), {
  branchName: "feature",
  fromCommitId: "c1",
  firstCommitMessage: "x",
}) // branches: main, feature

function setup(overrides = {}) {
  const onRename = vi.fn()
  render(
    <RenameBranchDialog
      open
      onOpenChange={vi.fn()}
      model={model}
      currentName="feature"
      onRename={onRename}
      {...overrides}
    />,
  )
  return onRename
}

describe("RenameBranchDialog", () => {
  it("prefills the input with the current name", () => {
    setup()
    expect(screen.getByLabelText(/branch name/i)).toHaveValue("feature")
  })

  it("shows an error and does not call onRename on a duplicate name", async () => {
    const onRename = setup()
    await userEvent.clear(screen.getByLabelText(/branch name/i))
    await userEvent.type(screen.getByLabelText(/branch name/i), "main")
    await userEvent.click(screen.getByRole("button", { name: /^rename$/i }))
    expect(screen.getByText("a branch with that name already exists")).toBeInTheDocument()
    expect(onRename).not.toHaveBeenCalled()
  })

  it("shows a required error and does not call onRename on an empty name", async () => {
    const onRename = setup()
    await userEvent.clear(screen.getByLabelText(/branch name/i))
    await userEvent.click(screen.getByRole("button", { name: /^rename$/i }))
    expect(screen.getByText("required")).toBeInTheDocument()
    expect(onRename).not.toHaveBeenCalled()
  })

  it("calls onRename with the trimmed new name on valid submit", async () => {
    const onRename = setup()
    await userEvent.clear(screen.getByLabelText(/branch name/i))
    await userEvent.type(screen.getByLabelText(/branch name/i), "  develop  ")
    await userEvent.click(screen.getByRole("button", { name: /^rename$/i }))
    expect(onRename).toHaveBeenCalledWith("develop")
  })
})
