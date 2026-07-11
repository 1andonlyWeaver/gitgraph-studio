import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { MergeBranchDialog } from "./MergeBranchDialog"

function setup(onMerge = vi.fn()) {
  render(
    <MergeBranchDialog
      open
      onOpenChange={vi.fn()}
      originBranch="feature"
      targetOptions={["main", "release"]}
      onMerge={onMerge}
    />,
  )
  return onMerge
}

describe("MergeBranchDialog", () => {
  it("labels the target as 'Target branch' (not 'Destiny')", () => {
    setup()
    expect(screen.getByText(/target branch/i)).toBeInTheDocument()
    expect(screen.queryByText(/destiny/i)).not.toBeInTheDocument()
  })

  it("shows a direction-clear preview", () => {
    setup()
    // default target is the first option
    expect(screen.getByText(/will merge/i)).toHaveTextContent(/feature.*into.*main/i)
  })

  it("merges into the chosen target (defaults to the first option)", async () => {
    const onMerge = setup()
    await userEvent.click(screen.getByRole("button", { name: /^merge$/i }))
    expect(onMerge).toHaveBeenCalledWith("main")
  })
})
