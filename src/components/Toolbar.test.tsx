import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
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
    onCopyShareLink: vi.fn(),
    onImportFile: vi.fn(),
    onDownloadJson: vi.fn(),
    onDownloadPng: vi.fn(),
    onDownloadSvg: vi.fn(),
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

  it("renders a provided viewControl in the toolbar", () => {
    renderWithTooltip(<Toolbar {...props({ viewControl: <button>my-view-control</button> })} />)
    expect(screen.getByRole("button", { name: "my-view-control" })).toBeInTheDocument()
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

describe("Toolbar — mobile layout", () => {
  const realMatchMedia = window.matchMedia
  beforeEach(() => {
    // Simulate a phone-width viewport so useIsMobile() reports mobile.
    window.matchMedia = vi.fn().mockImplementation((q: string) => ({
      matches: true,
      media: q,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia
  })
  afterEach(() => {
    window.matchMedia = realMatchMedia
  })

  it("keeps Undo and Redo inline", () => {
    renderWithTooltip(<Toolbar {...props({ canUndo: true, canRedo: true })} />)
    expect(screen.getByRole("button", { name: /^undo$/i })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /^redo$/i })).toBeInTheDocument()
  })

  it("moves Transpose / New graph off the bar and into a More menu", async () => {
    const user = userEvent.setup()
    renderWithTooltip(<Toolbar {...props()} />)
    // Not inline anymore...
    expect(screen.queryByRole("button", { name: /transpose to/i })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /new graph/i })).not.toBeInTheDocument()
    // ...they live in the overflow menu instead.
    await user.click(screen.getByRole("button", { name: /more actions/i }))
    expect(screen.getByRole("menuitem", { name: /transpose to/i })).toBeInTheDocument()
    expect(screen.getByRole("menuitem", { name: /new graph/i })).toBeInTheDocument()
  })

  it("fires Transpose and New graph from the More menu", async () => {
    const user = userEvent.setup()
    const p = props()
    renderWithTooltip(<Toolbar {...p} />)
    await user.click(screen.getByRole("button", { name: /more actions/i }))
    await user.click(screen.getByRole("menuitem", { name: /transpose to/i }))
    await user.click(screen.getByRole("button", { name: /more actions/i }))
    await user.click(screen.getByRole("menuitem", { name: /new graph/i }))
    expect(p.onTranspose).toHaveBeenCalledOnce()
    expect(p.onNewGraph).toHaveBeenCalledOnce()
  })

  it("fires the theme toggle from the More menu and flips its label with the theme", async () => {
    const user = userEvent.setup()
    const p = props({ theme: "light" })
    const { rerender } = renderWithTooltip(<Toolbar {...p} />)
    await user.click(screen.getByRole("button", { name: /more actions/i }))
    // A light theme offers to switch to dark.
    await user.click(screen.getByRole("menuitem", { name: /dark theme/i }))
    expect(p.onToggleTheme).toHaveBeenCalledOnce()
    // A dark theme offers to switch to light.
    rerender(<Toolbar {...props({ theme: "dark" })} />)
    await user.click(screen.getByRole("button", { name: /more actions/i }))
    expect(screen.getByRole("menuitem", { name: /light theme/i })).toBeInTheDocument()
  })
})

describe("Toolbar share menu (desktop)", () => {
  it("exposes a Share / export trigger that fires Download JSON", async () => {
    const user = userEvent.setup()
    const p = props()
    renderWithTooltip(<Toolbar {...p} />)
    await user.click(screen.getByRole("button", { name: /share \/ export/i }))
    await user.click(await screen.findByText("Download JSON"))
    expect(p.onDownloadJson).toHaveBeenCalledOnce()
  })
})

describe("Toolbar — playback", () => {
  it("renders a Play button when onPlay is provided and fires it", async () => {
    const onPlay = vi.fn()
    renderWithTooltip(<Toolbar {...props({ onPlay, canPlay: true })} />)
    const play = screen.getByRole("button", { name: /play from start/i })
    await userEvent.click(play)
    expect(onPlay).toHaveBeenCalledOnce()
  })

  it("disables the Play button when canPlay is false", () => {
    renderWithTooltip(<Toolbar {...props({ onPlay: vi.fn(), canPlay: false })} />)
    expect(screen.getByRole("button", { name: /play from start/i })).toBeDisabled()
  })

  it("omits the Play button when no onPlay is given", () => {
    renderWithTooltip(<Toolbar {...props()} />)
    expect(screen.queryByRole("button", { name: /play from start/i })).not.toBeInTheDocument()
  })

  it("presenting mode hides editing controls and shows a static title", () => {
    renderWithTooltip(<Toolbar {...props({ title: "Demo graph", presenting: true })} />)
    // Static title text, not an editable input.
    expect(screen.getByText("Demo graph")).toBeInTheDocument()
    expect(screen.queryByPlaceholderText("Untitled graph")).not.toBeInTheDocument()
    // Editing/undo controls are gone; the theme toggle stays.
    expect(screen.queryByRole("button", { name: /^undo$/i })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /new graph/i })).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: /toggle theme/i })).toBeInTheDocument()
  })
})
