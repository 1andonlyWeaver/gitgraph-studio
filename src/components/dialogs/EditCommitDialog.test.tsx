import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { EditCommitDialog } from "./EditCommitDialog"

function setup(overrides: Partial<React.ComponentProps<typeof EditCommitDialog>> = {}) {
  const onEdit = vi.fn()
  render(
    <EditCommitDialog
      open
      onOpenChange={vi.fn()}
      initialMessage="old subject"
      initialTag=""
      initialBody=""
      onEdit={onEdit}
      {...overrides}
    />,
  )
  return onEdit
}

describe("EditCommitDialog", () => {
  // Note: getByLabelText(/commit message/i) is ambiguous here — Radix's DialogContent
  // auto-wires aria-labelledby to the DialogTitle ("Edit commit message"), whose text
  // also matches the /commit message/i regex, so the query resolves to both the actual
  // <input> (via its <label>) and the dialog wrapper (via aria-labelledby). Query by the
  // textbox role instead: it targets exactly the same input via the same label
  // association, but doesn't consider the non-textbox wrapper element.
  it("pre-fills the current message, tag, and body", () => {
    setup({ initialTag: "v1.0", initialBody: "notes here" })
    expect(screen.getByRole("textbox", { name: /commit message/i })).toHaveValue("old subject")
    expect(screen.getByRole("textbox", { name: /^tag$/i })).toHaveValue("v1.0")
    expect(screen.getByRole("textbox", { name: /annotation/i })).toHaveValue("notes here")
  })

  it("shows a placeholder on the tag field", () => {
    setup()
    expect(screen.getByRole("textbox", { name: /^tag$/i })).toHaveAttribute(
      "placeholder",
      "e.g. v1.0",
    )
  })

  it("requires a non-empty message", async () => {
    const onEdit = setup()
    await userEvent.clear(screen.getByRole("textbox", { name: /commit message/i }))
    await userEvent.click(screen.getByRole("button", { name: /^edit commit$/i }))
    expect(screen.getByText("required")).toBeInTheDocument()
    expect(onEdit).not.toHaveBeenCalled()
  })

  it("submits the trimmed message, tag, and body", async () => {
    const onEdit = setup()
    const message = screen.getByRole("textbox", { name: /commit message/i })
    const tag = screen.getByRole("textbox", { name: /^tag$/i })
    const body = screen.getByRole("textbox", { name: /annotation/i })
    await userEvent.clear(message)
    await userEvent.type(message, "  new subject  ")
    await userEvent.type(tag, "  v2.0  ")
    await userEvent.type(body, "  some notes  ")
    await userEvent.click(screen.getByRole("button", { name: /^edit commit$/i }))
    expect(onEdit).toHaveBeenCalledWith("new subject", "v2.0", "some notes")
  })

  it("submits empty tag/body as empty strings when left blank", async () => {
    const onEdit = setup()
    await userEvent.click(screen.getByRole("button", { name: /^edit commit$/i }))
    expect(onEdit).toHaveBeenCalledWith("old subject", "", "")
  })

  it("resets fields from initials each time it opens", () => {
    const { rerender } = render(
      <EditCommitDialog
        open={false}
        onOpenChange={vi.fn()}
        initialMessage="first"
        initialTag="t1"
        initialBody="b1"
        onEdit={vi.fn()}
      />,
    )
    rerender(
      <EditCommitDialog
        open
        onOpenChange={vi.fn()}
        initialMessage="second"
        initialTag="t2"
        initialBody="b2"
        onEdit={vi.fn()}
      />,
    )
    expect(screen.getByRole("textbox", { name: /commit message/i })).toHaveValue("second")
    expect(screen.getByRole("textbox", { name: /^tag$/i })).toHaveValue("t2")
    expect(screen.getByRole("textbox", { name: /annotation/i })).toHaveValue("b2")
  })
})
