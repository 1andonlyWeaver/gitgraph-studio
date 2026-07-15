import { fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"
import App from "./App"
import { GitProvider } from "./store/GitProvider"

function renderApp() {
  return render(
    <GitProvider>
      <App />
    </GitProvider>,
  )
}

describe("App", () => {
  it("renders the canvas and the Create Branch action", () => {
    renderApp()
    expect(screen.getByTestId("git-graph-canvas")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /create branch/i })).toBeInTheDocument()
  })

  it("creates a branch through the dialog", async () => {
    renderApp()
    await userEvent.click(screen.getByRole("button", { name: /create branch/i }))
    const dialog = screen.getByRole("dialog")
    await userEvent.type(within(dialog).getByLabelText(/branch name/i), "feature")
    await userEvent.click(within(dialog).getByRole("button", { name: /^create$/i }))
    // Dialog closes on success (behavioral check: the branch-name field is gone —
    // Radix Presence can linger under jsdom pending an animationend that never fires).
    await waitFor(() => expect(screen.queryByLabelText(/branch name/i)).not.toBeInTheDocument())
    // The new commit dot exists in the canvas (2 commits now). waitFor lets React
    // flush the create-branch state update and re-render into the canvas.
    const canvas = screen.getByTestId("git-graph-canvas")
    await waitFor(() => expect(canvas.querySelectorAll("circle").length).toBe(2))
  })

  it("selects a commit by clicking its dot, then can deselect", async () => {
    renderApp()
    const canvas = screen.getByTestId("git-graph-canvas")
    await waitFor(() => expect(canvas.querySelector("circle")).not.toBeNull())
    const dot = canvas.querySelector("circle") as SVGCircleElement
    dot.dispatchEvent(new MouseEvent("click", { bubbles: true }))
    expect(await screen.findByRole("button", { name: /add commit/i })).toBeInTheDocument()
    await userEvent.click(screen.getByRole("button", { name: /deselect/i }))
    expect(
      screen.getByText(/select a commit dot to edit it/i),
    ).toBeInTheDocument()
  })

  it("transposes orientation via the toolbar without breaking the graph", async () => {
    renderApp()
    const canvas = screen.getByTestId("git-graph-canvas")
    await waitFor(() => expect(canvas.querySelectorAll("circle").length).toBe(1))

    // Initial model orientation is "vertical" (seed default), so the toolbar
    // offers to transpose it to horizontal.
    expect(
      screen.getByRole("button", { name: /transpose to horizontal/i }),
    ).toBeInTheDocument()

    await userEvent.click(screen.getByRole("button", { name: /transpose/i }))

    expect(
      screen.getByRole("button", { name: /transpose to vertical/i }),
    ).toBeInTheDocument()
    // Graph re-renders cleanly under the new orientation (still one dot, one svg).
    await waitFor(() => expect(canvas.querySelectorAll("circle").length).toBe(1))
    expect(canvas.querySelectorAll("svg").length).toBe(1)
  })

  it("undo/redo via the toolbar walks history back and forward", async () => {
    renderApp()
    const canvas = screen.getByTestId("git-graph-canvas")
    await waitFor(() => expect(canvas.querySelectorAll("circle").length).toBe(1))

    await userEvent.click(screen.getByRole("button", { name: /create branch/i }))
    const dialog = screen.getByRole("dialog")
    await userEvent.type(within(dialog).getByLabelText(/branch name/i), "feature")
    await userEvent.click(within(dialog).getByRole("button", { name: /^create$/i }))
    await waitFor(() => expect(canvas.querySelectorAll("circle").length).toBe(2))

    expect(screen.getByRole("button", { name: /undo/i })).toBeEnabled()
    await userEvent.click(screen.getByRole("button", { name: /undo/i }))
    await waitFor(() => expect(canvas.querySelectorAll("circle").length).toBe(1))

    expect(screen.getByRole("button", { name: /redo/i })).toBeEnabled()
    await userEvent.click(screen.getByRole("button", { name: /redo/i }))
    await waitFor(() => expect(canvas.querySelectorAll("circle").length).toBe(2))
  })

  it("renames a branch through the inspector dialog and shows the new label in the canvas", async () => {
    renderApp()
    const canvas = screen.getByTestId("git-graph-canvas")
    await waitFor(() => expect(canvas.querySelector("circle")).not.toBeNull())

    const dot = canvas.querySelector("circle") as SVGCircleElement
    dot.dispatchEvent(new MouseEvent("click", { bubbles: true }))
    expect(await screen.findByRole("button", { name: /add commit/i })).toBeInTheDocument()

    await userEvent.click(screen.getByRole("button", { name: /^branch$/i }))
    await userEvent.click(screen.getByRole("menuitem", { name: /rename branch/i }))
    const dialog = screen.getByRole("dialog")
    const nameInput = within(dialog).getByLabelText(/branch name/i)
    await userEvent.clear(nameInput)
    await userEvent.type(nameInput, "trunk")
    await userEvent.click(within(dialog).getByRole("button", { name: /^rename$/i }))

    await waitFor(() => expect(screen.queryByLabelText(/branch name/i)).not.toBeInTheDocument())
    await waitFor(() => expect(canvas.textContent).toContain("trunk"))
  })

  it("deletes a selected commit via the confirm dialog, dropping the dot count", async () => {
    renderApp()
    const canvas = screen.getByTestId("git-graph-canvas")
    await waitFor(() => expect(canvas.querySelectorAll("circle").length).toBe(1))

    // Create a branch so there is a non-root commit to delete without collapsing
    // the whole graph to empty.
    await userEvent.click(screen.getByRole("button", { name: /create branch/i }))
    const dialog = screen.getByRole("dialog")
    await userEvent.type(within(dialog).getByLabelText(/branch name/i), "feature")
    await userEvent.click(within(dialog).getByRole("button", { name: /^create$/i }))
    await waitFor(() => expect(canvas.querySelectorAll("circle").length).toBe(2))

    const dots = canvas.querySelectorAll("circle")
    const newDot = dots[dots.length - 1] as SVGCircleElement
    newDot.dispatchEvent(new MouseEvent("click", { bubbles: true }))
    expect(await screen.findByRole("button", { name: /add commit/i })).toBeInTheDocument()

    // The inspector's own "Delete commit" button is unambiguous here (dialog not yet open).
    await userEvent.click(screen.getByRole("button", { name: /delete commit/i }))
    expect(await screen.findByText(/delete this commit\?/i)).toBeInTheDocument()

    // Once the confirm dialog is open, confirm within it to disambiguate from the
    // inspector's own "Delete commit" button still in the DOM behind it.
    const confirmDialog = screen.getByRole("dialog")
    await userEvent.click(within(confirmDialog).getByRole("button", { name: /^delete$/i }))

    await waitFor(() => expect(canvas.querySelectorAll("circle").length).toBe(1))
  })

  it("moves a branch's lane left via the inspector without breaking the graph", async () => {
    renderApp()
    const canvas = screen.getByTestId("git-graph-canvas")
    await waitFor(() => expect(canvas.querySelectorAll("circle").length).toBe(1))

    // Create a second branch so there is a neighbor lane to move into.
    await userEvent.click(screen.getByRole("button", { name: /create branch/i }))
    const dialog = screen.getByRole("dialog")
    await userEvent.type(within(dialog).getByLabelText(/branch name/i), "feature")
    await userEvent.click(within(dialog).getByRole("button", { name: /^create$/i }))
    await waitFor(() => expect(canvas.querySelectorAll("circle").length).toBe(2))

    // Select the commit on the non-leftmost branch ("feature").
    const dots = canvas.querySelectorAll("circle")
    const featureDot = dots[dots.length - 1] as SVGCircleElement
    featureDot.dispatchEvent(new MouseEvent("click", { bubbles: true }))
    expect(await screen.findByRole("button", { name: /add commit/i })).toBeInTheDocument()

    await userEvent.click(screen.getByRole("button", { name: /^branch$/i }))
    await userEvent.click(screen.getByRole("menuitem", { name: /move branch left/i }))

    // Graph re-renders cleanly and the branch label is still present.
    await waitFor(() => expect(canvas.querySelectorAll("circle").length).toBe(2))
    expect(canvas.textContent).toContain("feature")
  })

  it("surfaces a graph warning and selects its commit when its row is clicked", async () => {
    renderApp()
    // Create a branch and leave it unmerged → an "unmerged-branch" warning appears.
    await userEvent.click(screen.getByRole("button", { name: /create branch/i }))
    const dialog = screen.getByRole("dialog")
    await userEvent.type(within(dialog).getByLabelText(/branch name/i), "feature")
    await userEvent.click(within(dialog).getByRole("button", { name: /^create$/i }))
    await waitFor(() => expect(screen.queryByLabelText(/branch name/i)).not.toBeInTheDocument())

    // The panel lists the unmerged-branch warning.
    const warning = await screen.findByText("'feature' is never merged")
    expect(warning).toBeInTheDocument()

    // Clicking the warning row selects its commit → the commit inspector appears.
    await userEvent.click(warning)
    expect(await screen.findByRole("button", { name: /add commit/i })).toBeInTheDocument()
  })

  it("zooms the canvas in and resets via the zoom controls", async () => {
    renderApp()
    const readout = () => screen.getByRole("button", { name: /reset zoom/i })
    expect(readout()).toHaveTextContent("100%")

    await userEvent.click(screen.getByRole("button", { name: /zoom in/i }))
    expect(readout()).toHaveTextContent("125%")
    await userEvent.click(screen.getByRole("button", { name: /zoom in/i }))
    expect(readout()).toHaveTextContent("150%")

    await userEvent.click(readout())
    expect(readout()).toHaveTextContent("100%")
  })

  it("clamps canvas zoom-out at the 50% minimum", async () => {
    renderApp()
    const zoomOut = screen.getByRole("button", { name: /zoom out/i })
    await userEvent.click(zoomOut) // 100 → 75
    await userEvent.click(zoomOut) // 75 → 50
    expect(screen.getByRole("button", { name: /reset zoom/i })).toHaveTextContent("50%")
    expect(zoomOut).toBeDisabled()
  })

  it("clamps canvas zoom-in at the 250% maximum", async () => {
    renderApp()
    const zoomIn = screen.getByRole("button", { name: /zoom in/i })
    // 100 → 125 → … → 250 is six +25% steps.
    for (let i = 0; i < 6; i++) await userEvent.click(zoomIn)
    expect(screen.getByRole("button", { name: /reset zoom/i })).toHaveTextContent("250%")
    expect(zoomIn).toBeDisabled()
  })

  it("starts the warnings panel collapsed on a phone-width viewport", async () => {
    const realMatchMedia = window.matchMedia
    window.matchMedia = ((q: string) => ({
      matches: true,
      media: q,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia
    try {
      renderApp()
      // Raise a warning by leaving a new branch unmerged.
      await userEvent.click(screen.getByRole("button", { name: /create branch/i }))
      const dialog = screen.getByRole("dialog")
      await userEvent.type(within(dialog).getByLabelText(/branch name/i), "feature")
      await userEvent.click(within(dialog).getByRole("button", { name: /^create$/i }))
      await waitFor(() => expect(screen.queryByLabelText(/branch name/i)).not.toBeInTheDocument())
      // On mobile the panel opens collapsed → the summary pill, not the expanded list.
      expect(await screen.findByText(/1 warning/)).toBeInTheDocument()
      expect(screen.queryByText("'feature' is never merged")).not.toBeInTheDocument()
    } finally {
      window.matchMedia = realMatchMedia
    }
  })

  it("hides a branch's commits when unchecked in the View menu", async () => {
    const user = userEvent.setup()
    renderApp()
    const canvas = screen.getByTestId("git-graph-canvas")

    // Create a second branch so there are two dots.
    await user.click(screen.getByRole("button", { name: /create branch/i }))
    const dialog = screen.getByRole("dialog")
    await user.type(within(dialog).getByLabelText(/branch name/i), "feature")
    await user.click(within(dialog).getByRole("button", { name: /^create$/i }))
    await waitFor(() => expect(canvas.querySelectorAll("circle").length).toBe(2))

    // Open the View menu and hide "feature" (scope to the menu item — "feature"
    // also appears as a branch pill in the canvas SVG).
    const trigger = screen.getByRole("button", { name: /view options/i })
    fireEvent.pointerDown(trigger, { button: 0, isPrimary: true })
    fireEvent.pointerUp(trigger, { button: 0, isPrimary: true })
    fireEvent.click(trigger)
    await user.click(await screen.findByRole("menuitemcheckbox", { name: /feature/i }))

    await waitFor(() => expect(canvas.querySelectorAll("circle").length).toBe(1))
  })

  it("deselects a commit when its branch is hidden via the View menu", async () => {
    const user = userEvent.setup()
    renderApp()
    const canvas = screen.getByTestId("git-graph-canvas")

    await user.click(screen.getByRole("button", { name: /create branch/i }))
    const dialog = screen.getByRole("dialog")
    await user.type(within(dialog).getByLabelText(/branch name/i), "feature")
    await user.click(within(dialog).getByRole("button", { name: /^create$/i }))
    await waitFor(() => expect(canvas.querySelectorAll("circle").length).toBe(2))

    // Select the feature commit (the last dot).
    const dots = canvas.querySelectorAll("circle")
    ;(dots[dots.length - 1] as SVGCircleElement).dispatchEvent(new MouseEvent("click", { bubbles: true }))
    expect(await screen.findByRole("button", { name: /add commit/i })).toBeInTheDocument()

    // Hide "feature" → selection should clear (inspector gone, placeholder back).
    const trigger = screen.getByRole("button", { name: /view options/i })
    fireEvent.pointerDown(trigger, { button: 0, isPrimary: true })
    fireEvent.pointerUp(trigger, { button: 0, isPrimary: true })
    fireEvent.click(trigger)
    await user.click(await screen.findByRole("menuitemcheckbox", { name: /feature/i }))

    await waitFor(() =>
      expect(screen.queryByRole("button", { name: /add commit/i })).not.toBeInTheDocument(),
    )
    expect(screen.getByText(/select a commit dot to edit it/i)).toBeInTheDocument()
  })

  it("hides the warnings panel when warnings are switched off", async () => {
    renderApp()
    await userEvent.click(screen.getByRole("button", { name: /create branch/i }))
    const dialog = screen.getByRole("dialog")
    await userEvent.type(within(dialog).getByLabelText(/branch name/i), "feature")
    await userEvent.click(within(dialog).getByRole("button", { name: /^create$/i }))
    await waitFor(() => expect(screen.queryByLabelText(/branch name/i)).not.toBeInTheDocument())
    expect(await screen.findByText("'feature' is never merged")).toBeInTheDocument()

    // Turn the whole warnings layer off via the toolbar menu.
    const trigger = screen.getByRole("button", { name: /graph warnings/i })
    fireEvent.pointerDown(trigger, { button: 0, isPrimary: true })
    fireEvent.pointerUp(trigger, { button: 0, isPrimary: true })
    fireEvent.click(trigger)
    await userEvent.click(await screen.findByText("Show graph warnings"))

    await waitFor(() => expect(screen.queryByText("'feature' is never merged")).not.toBeInTheDocument())
  })
})

describe("App — playback", () => {
  async function seedTwoCommits(user: ReturnType<typeof userEvent.setup>, canvas: HTMLElement) {
    await user.click(screen.getByRole("button", { name: /create branch/i }))
    const dialog = screen.getByRole("dialog")
    await user.type(within(dialog).getByLabelText(/branch name/i), "feature")
    await user.click(within(dialog).getByRole("button", { name: /^create$/i }))
    await waitFor(() => expect(canvas.querySelectorAll("circle").length).toBe(2))
  }

  it("enters playback: shows the bar, reveals the first commit, hides editing chrome", async () => {
    const user = userEvent.setup()
    renderApp()
    const canvas = screen.getByTestId("git-graph-canvas")
    await seedTwoCommits(user, canvas)
    // The unmerged 'feature' branch shows a warning in the panel.
    expect(await screen.findByText("'feature' is never merged")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /play from start/i }))

    expect(screen.getByText("1 / 2")).toBeInTheDocument()
    await waitFor(() => expect(canvas.querySelectorAll("circle").length).toBe(1))
    // Editing chrome + warnings panel are gone.
    expect(screen.queryByRole("button", { name: /create branch/i })).not.toBeInTheDocument()
    expect(screen.queryByText("'feature' is never merged")).not.toBeInTheDocument()
  })

  it("steps forward and backward through the commits", async () => {
    const user = userEvent.setup()
    renderApp()
    const canvas = screen.getByTestId("git-graph-canvas")
    await seedTwoCommits(user, canvas)
    await user.click(screen.getByRole("button", { name: /play from start/i }))
    await waitFor(() => expect(canvas.querySelectorAll("circle").length).toBe(1))

    await user.click(screen.getByRole("button", { name: /next commit/i }))
    expect(screen.getByText("2 / 2")).toBeInTheDocument()
    await waitFor(() => expect(canvas.querySelectorAll("circle").length).toBe(2))
    expect(screen.getByRole("button", { name: /next commit/i })).toBeDisabled()

    await user.click(screen.getByRole("button", { name: /previous commit/i }))
    expect(screen.getByText("1 / 2")).toBeInTheDocument()
    await waitFor(() => expect(canvas.querySelectorAll("circle").length).toBe(1))
  })

  it("exits playback and restores the editor", async () => {
    const user = userEvent.setup()
    renderApp()
    const canvas = screen.getByTestId("git-graph-canvas")
    await seedTwoCommits(user, canvas)
    await user.click(screen.getByRole("button", { name: /play from start/i }))
    await waitFor(() => expect(canvas.querySelectorAll("circle").length).toBe(1))

    await user.click(screen.getByRole("button", { name: /exit playback/i }))
    expect(screen.getByRole("button", { name: /create branch/i })).toBeInTheDocument()
    await waitFor(() => expect(canvas.querySelectorAll("circle").length).toBe(2))
  })

  it("advances with the arrow key and exits with Escape", async () => {
    const user = userEvent.setup()
    renderApp()
    const canvas = screen.getByTestId("git-graph-canvas")
    await seedTwoCommits(user, canvas)
    await user.click(screen.getByRole("button", { name: /play from start/i }))
    await waitFor(() => expect(canvas.querySelectorAll("circle").length).toBe(1))

    fireEvent.keyDown(document.body, { key: "ArrowRight" })
    expect(screen.getByText("2 / 2")).toBeInTheDocument()
    await waitFor(() => expect(canvas.querySelectorAll("circle").length).toBe(2))

    fireEvent.keyDown(document.body, { key: "Escape" })
    expect(screen.getByRole("button", { name: /create branch/i })).toBeInTheDocument()
  })
})
