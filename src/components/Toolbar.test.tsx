import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { renderWithTooltip } from "@/test/utils"
import { Toolbar } from "./Toolbar"

function props(overrides: Partial<React.ComponentProps<typeof Toolbar>> = {}) {
  return {
    title: undefined,
    orientation: "vertical" as const,
    canUndo: false,
    canRedo: false,
    theme: "light" as const,
    onTitleChange: vi.fn(),
    onTranspose: vi.fn(),
    onUndo: vi.fn(),
    onRedo: vi.fn(),
    onNewGraph: vi.fn(),
    onToggleTheme: vi.fn(),
    ...overrides,
  }
}

describe("Toolbar", () => {
  it("shows the placeholder when title is undefined", () => {
    renderWithTooltip(<Toolbar {...props()} />)
    expect(screen.getByPlaceholderText("Untitled graph")).toHaveValue("")
  })

  it("shows the given title", () => {
    renderWithTooltip(<Toolbar {...props({ title: "My graph" })} />)
    expect(screen.getByPlaceholderText("Untitled graph")).toHaveValue("My graph")
  })

  it("does not fire onTitleChange while typing (local state only)", async () => {
    const p = props()
    renderWithTooltip(<Toolbar {...p} />)
    const input = screen.getByPlaceholderText("Untitled graph")
    await userEvent.type(input, "My graph")
    expect(input).toHaveValue("My graph")
    expect(p.onTitleChange).not.toHaveBeenCalled()
  })

  it("fires onTitleChange once on blur, with the fully typed value", async () => {
    const p = props()
    renderWithTooltip(<Toolbar {...p} />)
    const input = screen.getByPlaceholderText("Untitled graph")
    await userEvent.type(input, "My graph")
    await userEvent.tab()
    expect(p.onTitleChange).toHaveBeenCalledOnce()
    expect(p.onTitleChange).toHaveBeenCalledWith("My graph")
  })

  it("fires onTitleChange on Enter (which blurs the input)", async () => {
    const p = props()
    renderWithTooltip(<Toolbar {...p} />)
    const input = screen.getByPlaceholderText("Untitled graph")
    await userEvent.type(input, "My graph{Enter}")
    expect(p.onTitleChange).toHaveBeenCalledOnce()
    expect(p.onTitleChange).toHaveBeenCalledWith("My graph")
    expect(input).not.toHaveFocus()
  })

  it("disables Undo/Redo when canUndo/canRedo are false", () => {
    renderWithTooltip(<Toolbar {...props({ canUndo: false, canRedo: false })} />)
    expect(screen.getByRole("button", { name: /^undo$/i })).toBeDisabled()
    expect(screen.getByRole("button", { name: /^redo$/i })).toBeDisabled()
  })

  it("enables Undo/Redo when canUndo/canRedo are true", () => {
    renderWithTooltip(<Toolbar {...props({ canUndo: true, canRedo: true })} />)
    expect(screen.getByRole("button", { name: /^undo$/i })).toBeEnabled()
    expect(screen.getByRole("button", { name: /^redo$/i })).toBeEnabled()
  })

  it("has a Transpose button that reflects the current orientation", () => {
    renderWithTooltip(<Toolbar {...props({ orientation: "horizontal" })} />)
    expect(
      screen.getByRole("button", { name: /transpose to vertical/i }),
    ).toBeInTheDocument()
  })

  it("flips the Transpose label for the other orientation", () => {
    renderWithTooltip(<Toolbar {...props({ orientation: "vertical" })} />)
    expect(
      screen.getByRole("button", { name: /transpose to horizontal/i }),
    ).toBeInTheDocument()
  })

  it("has a Toggle theme button regardless of theme", () => {
    const { rerender } = renderWithTooltip(<Toolbar {...props({ theme: "light" })} />)
    expect(screen.getByRole("button", { name: /toggle theme/i })).toBeInTheDocument()
    rerender(<Toolbar {...props({ theme: "dark" })} />)
    expect(screen.getByRole("button", { name: /toggle theme/i })).toBeInTheDocument()
  })

  it("fires each handler on its respective button", async () => {
    const p = props({ canUndo: true, canRedo: true })
    renderWithTooltip(<Toolbar {...p} />)
    await userEvent.click(screen.getByRole("button", { name: /transpose/i }))
    await userEvent.click(screen.getByRole("button", { name: /^undo$/i }))
    await userEvent.click(screen.getByRole("button", { name: /^redo$/i }))
    await userEvent.click(screen.getByRole("button", { name: /toggle theme/i }))
    await userEvent.click(screen.getByRole("button", { name: /new graph/i }))
    expect(p.onTranspose).toHaveBeenCalledOnce()
    expect(p.onUndo).toHaveBeenCalledOnce()
    expect(p.onRedo).toHaveBeenCalledOnce()
    expect(p.onToggleTheme).toHaveBeenCalledOnce()
    expect(p.onNewGraph).toHaveBeenCalledOnce()
  })
})
