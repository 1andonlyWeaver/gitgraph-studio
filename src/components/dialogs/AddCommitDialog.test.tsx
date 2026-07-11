import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { AddCommitDialog } from "./AddCommitDialog"

function setup(onAdd = vi.fn()) {
  render(<AddCommitDialog open onOpenChange={vi.fn()} branchName="main" onAdd={onAdd} />)
  return onAdd
}

describe("AddCommitDialog", () => {
  it("names the target branch", () => {
    setup()
    expect(screen.getByText(/add commit to branch/i)).toBeInTheDocument()
    expect(screen.getByText("main")).toBeInTheDocument()
  })

  it("requires a message", async () => {
    const onAdd = setup()
    await userEvent.click(screen.getByRole("button", { name: /^create commit$/i }))
    expect(screen.getByText("required")).toBeInTheDocument()
    expect(onAdd).not.toHaveBeenCalled()
  })

  it("submits the message", async () => {
    const onAdd = setup()
    await userEvent.type(screen.getByLabelText(/commit message/i), "did work")
    await userEvent.click(screen.getByRole("button", { name: /^create commit$/i }))
    expect(onAdd).toHaveBeenCalledWith("did work")
  })
})
