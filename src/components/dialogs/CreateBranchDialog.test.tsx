import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { findCommit } from "@/model/helpers"
import { createBranch, createInitialModel } from "@/model/operations"
import { CreateBranchDialog } from "./CreateBranchDialog"

const model = createBranch(createInitialModel(), {
  branchName: "feature",
  fromCommitId: "c1",
  firstCommitMessage: "x",
}) // branches: main (c1), feature (c2)

const originCommit = findCommit(model, "c1")! // main's first commit, subject "first commit message"

function setup(onCreate = vi.fn()) {
  render(
    <CreateBranchDialog
      open
      onOpenChange={vi.fn()}
      model={model}
      originCommit={originCommit}
      onCreate={onCreate}
    />,
  )
  return onCreate
}

describe("CreateBranchDialog", () => {
  it("shows the origin commit's branch and subject as a read-only 'Branching from' line (no branch picker)", () => {
    setup()
    expect(screen.getByText(/branching from/i)).toBeInTheDocument()
    expect(screen.getByText("main")).toBeInTheDocument()
    expect(screen.getByText(/first commit message/)).toBeInTheDocument()
    expect(screen.queryByRole("radio")).not.toBeInTheDocument()
  })

  it("validates required branch name", async () => {
    const onCreate = setup()
    await userEvent.clear(screen.getByLabelText(/branch name/i))
    await userEvent.click(screen.getByRole("button", { name: /^create$/i }))
    expect(screen.getByText("required")).toBeInTheDocument()
    expect(onCreate).not.toHaveBeenCalled()
  })

  it("rejects a branch name equal to the origin commit's branch", async () => {
    const onCreate = setup()
    await userEvent.type(screen.getByLabelText(/branch name/i), "main")
    await userEvent.click(screen.getByRole("button", { name: /^create$/i }))
    expect(screen.getByText("branch name cannot be equal to base branch")).toBeInTheDocument()
    expect(onCreate).not.toHaveBeenCalled()
  })

  it("rejects a duplicate branch name", async () => {
    const onCreate = setup()
    await userEvent.type(screen.getByLabelText(/branch name/i), "feature")
    await userEvent.click(screen.getByRole("button", { name: /^create$/i }))
    expect(screen.getByText("a branch with that name already exists")).toBeInTheDocument()
    expect(onCreate).not.toHaveBeenCalled()
  })

  it("submits valid input with the origin commit implied (not part of the callback payload)", async () => {
    const onCreate = setup()
    await userEvent.type(screen.getByLabelText(/branch name/i), "hotfix")
    await userEvent.click(screen.getByRole("button", { name: /^create$/i }))
    expect(onCreate).toHaveBeenCalledWith({
      branchName: "hotfix",
      firstCommitMessage: "create new branch",
    })
  })
})
