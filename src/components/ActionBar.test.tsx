import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { createBranch, createInitialModel } from "@/model/operations"
import { renderWithTooltip } from "@/test/utils"
import { ActionBar } from "./ActionBar"

function props(overrides = {}) {
  return {
    model: createInitialModel(),
    selected: undefined,
    canMoveUp: true,
    canMoveDown: true,
    canMoveBranchLeft: true,
    canMoveBranchRight: true,
    onCreateBranch: vi.fn(),
    onAddCommit: vi.fn(),
    onMerge: vi.fn(),
    onEdit: vi.fn(),
    onMoveUp: vi.fn(),
    onMoveDown: vi.fn(),
    onDelete: vi.fn(),
    onRenameBranch: vi.fn(),
    onChangeColor: vi.fn(),
    onDeleteBranch: vi.fn(),
    onDeselect: vi.fn(),
    onMoveBranchLeft: vi.fn(),
    onMoveBranchRight: vi.fn(),
    ...overrides,
  }
}

describe("ActionBar", () => {
  it("always shows a Create Branch button", () => {
    renderWithTooltip(<ActionBar {...props()} />)
    expect(screen.getByRole("button", { name: /create branch/i })).toBeInTheDocument()
  })

  it("shows the placeholder hint when nothing is selected", () => {
    renderWithTooltip(<ActionBar {...props()} />)
    expect(
      screen.getByText(/create a branch to grow the graph/i),
    ).toBeInTheDocument()
  })

  it("shows the CommitInspector when a commit is selected", () => {
    const selected = { id: "c1", branch: "main", subject: "first commit message", kind: "normal" as const }
    renderWithTooltip(<ActionBar {...props({ selected })} />)
    expect(screen.getByRole("button", { name: /add commit/i })).toBeInTheDocument()
  })

  it("forwards move/delete props to the CommitInspector", () => {
    const selected = { id: "c1", branch: "main", subject: "first commit message", kind: "normal" as const }
    renderWithTooltip(<ActionBar {...props({ selected, canMoveUp: false, canMoveDown: false })} />)
    expect(screen.getByRole("button", { name: /move up/i })).toBeDisabled()
    expect(screen.getByRole("button", { name: /move down/i })).toBeDisabled()
    expect(screen.getByRole("button", { name: /delete commit/i })).toBeInTheDocument()
  })

  it("opens Create Branch on click", async () => {
    const p = props()
    renderWithTooltip(<ActionBar {...p} />)
    await userEvent.click(screen.getByRole("button", { name: /create branch/i }))
    expect(p.onCreateBranch).toHaveBeenCalledOnce()
  })

  it("fires inspector handlers when selected", async () => {
    const user = userEvent.setup()
    const selected = { id: "c1", branch: "main", subject: "first commit message", kind: "normal" as const }
    const p = props({ selected })
    renderWithTooltip(<ActionBar {...p} />)
    await user.click(screen.getByRole("button", { name: /move up/i }))
    await user.click(screen.getByRole("button", { name: /move down/i }))
    await user.click(screen.getByRole("button", { name: /delete commit/i }))

    await user.click(screen.getByRole("button", { name: /^branch$/i }))
    await user.click(screen.getByRole("menuitem", { name: /rename branch/i }))

    await user.click(screen.getByRole("button", { name: /^branch$/i }))
    await user.click(screen.getByRole("menuitem", { name: /delete branch/i }))

    expect(p.onMoveUp).toHaveBeenCalledOnce()
    expect(p.onMoveDown).toHaveBeenCalledOnce()
    expect(p.onDelete).toHaveBeenCalledOnce()
    expect(p.onRenameBranch).toHaveBeenCalledOnce()
    expect(p.onDeleteBranch).toHaveBeenCalledOnce()
  })

  it("forwards move-branch props to the CommitInspector (needs >1 branch to show the items)", async () => {
    const user = userEvent.setup()
    const model = createBranch(createInitialModel(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "x",
    })
    const selected = { id: "c1", branch: "main", subject: "first commit message", kind: "normal" as const }
    const p = props({ model, selected, canMoveBranchLeft: false })
    renderWithTooltip(<ActionBar {...p} />)

    await user.click(screen.getByRole("button", { name: /^branch$/i }))
    expect(screen.getByRole("menuitem", { name: /move branch left/i })).toHaveAttribute(
      "aria-disabled",
      "true",
    )
    await user.click(screen.getByRole("menuitem", { name: /move branch right/i }))
    expect(p.onMoveBranchRight).toHaveBeenCalledOnce()
  })
})
