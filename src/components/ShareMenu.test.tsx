import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { ShareMenu } from "./ShareMenu"

function setup(overrides = {}) {
  const handlers = {
    onCopyShareLink: vi.fn(),
    onImportFile: vi.fn(),
    onDownloadJson: vi.fn(),
    onDownloadPng: vi.fn(),
    onDownloadSvg: vi.fn(),
    ...overrides,
  }
  render(<ShareMenu {...handlers} />)
  return handlers
}

describe("ShareMenu", () => {
  it("invokes the handler for a chosen item", async () => {
    const user = userEvent.setup()
    const handlers = setup()
    await user.click(screen.getByRole("button", { name: /share \/ export/i }))
    await user.click(await screen.findByText("Copy share link"))
    expect(handlers.onCopyShareLink).toHaveBeenCalledOnce()
  })

  it("passes a picked file to onImportFile", async () => {
    const user = userEvent.setup()
    const onImportFile = vi.fn()
    setup({ onImportFile })
    const file = new File(["{}"], "graph.json", { type: "application/json" })
    // The hidden input is a sibling of the (portaled) menu, always in the DOM.
    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    await user.upload(input, file)
    expect(onImportFile).toHaveBeenCalledWith(file)
  })
})
