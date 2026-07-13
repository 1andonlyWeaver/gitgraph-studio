import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { BranchColorDialog } from "./BranchColorDialog"

function setup(overrides = {}) {
  const onApply = vi.fn()
  render(
    <BranchColorDialog
      open
      onOpenChange={vi.fn()}
      branchName="feature"
      defaultColor="#3366cc"
      onApply={onApply}
      {...overrides}
    />,
  )
  return onApply
}

describe("BranchColorDialog", () => {
  it("applies a normalized color on submit", async () => {
    const onApply = setup()
    const input = screen.getByLabelText(/hex or rgb/i)
    await userEvent.clear(input)
    await userEvent.type(input, "rgb(255, 0, 0)")
    await userEvent.click(screen.getByRole("button", { name: /^apply$/i }))
    expect(onApply).toHaveBeenCalledWith("#ff0000")
  })

  it("shows an error and does not apply an invalid color", async () => {
    const onApply = setup()
    const input = screen.getByLabelText(/hex or rgb/i)
    await userEvent.clear(input)
    await userEvent.type(input, "banana")
    await userEvent.click(screen.getByRole("button", { name: /^apply$/i }))
    expect(screen.getByRole("alert")).toBeInTheDocument()
    expect(onApply).not.toHaveBeenCalled()
  })

  it("clears the override when Reset to auto is clicked", async () => {
    const onApply = setup({ currentColor: "#ff0000" })
    await userEvent.click(screen.getByRole("button", { name: /reset to auto/i }))
    expect(onApply).toHaveBeenCalledWith(undefined)
  })

  it("prefills the current override when one is set", () => {
    setup({ currentColor: "#abcdef" })
    expect(screen.getByLabelText(/hex or rgb/i)).toHaveValue("#abcdef")
  })
})
