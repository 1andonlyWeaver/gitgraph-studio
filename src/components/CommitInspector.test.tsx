import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { createBranch, createInitialModel } from "@/model/operations"
import { renderWithTooltip } from "@/test/utils"
import { CommitInspector } from "./CommitInspector"

const singleBranch = createInitialModel()
const multiBranch = createBranch(createInitialModel(), {
  branchName: "feature",
  fromCommitId: "c1",
  firstCommitMessage: "x",
})
const commit = { id: "c1", branch: "main", subject: "first commit message", kind: "normal" as const }
const taggedCommit = { ...commit, tag: "v1.0" }

function handlers(overrides = {}) {
  return {
    canMoveUp: true,
    canMoveDown: true,
    canMoveBranchLeft: true,
    canMoveBranchRight: true,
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

/** Opens the "Branch" dropdown menu and returns the given menu item. */
async function openBranchMenuItem(user: ReturnType<typeof userEvent.setup>, name: RegExp) {
  await user.click(screen.getByRole("button", { name: /^branch$/i }))
  return screen.getByRole("menuitem", { name })
}

describe("CommitInspector", () => {
  it("shows the commit's branch and subject", () => {
    renderWithTooltip(<CommitInspector model={singleBranch} commit={commit} {...handlers()} />)
    expect(screen.getByText("main")).toBeInTheDocument()
    expect(screen.getByText("first commit message")).toBeInTheDocument()
  })

  it("shows a tag badge when the commit has a tag", () => {
    renderWithTooltip(<CommitInspector model={singleBranch} commit={taggedCommit} {...handlers()} />)
    expect(screen.getByText("v1.0")).toBeInTheDocument()
  })

  it("shows no tag badge when the commit has no tag", () => {
    renderWithTooltip(<CommitInspector model={singleBranch} commit={commit} {...handlers()} />)
    expect(screen.queryByText("v1.0")).not.toBeInTheDocument()
  })

  it("hides Merge when there is only one branch", async () => {
    const user = userEvent.setup()
    renderWithTooltip(<CommitInspector model={singleBranch} commit={commit} {...handlers()} />)
    await user.click(screen.getByRole("button", { name: /^branch$/i }))
    expect(screen.queryByRole("menuitem", { name: /merge/i })).not.toBeInTheDocument()
  })

  it("shows Merge when there is more than one branch", async () => {
    const user = userEvent.setup()
    renderWithTooltip(<CommitInspector model={multiBranch} commit={commit} {...handlers()} />)
    expect(await openBranchMenuItem(user, /merge/i)).toBeInTheDocument()
  })

  it("disables Move up/down per canMoveUp/canMoveDown", () => {
    renderWithTooltip(
      <CommitInspector
        model={singleBranch}
        commit={commit}
        {...handlers({ canMoveUp: false, canMoveDown: false })}
      />,
    )
    expect(screen.getByRole("button", { name: /move up/i })).toBeDisabled()
    expect(screen.getByRole("button", { name: /move down/i })).toBeDisabled()
  })

  it("enables Move up/down when canMoveUp/canMoveDown are true", () => {
    renderWithTooltip(<CommitInspector model={singleBranch} commit={commit} {...handlers()} />)
    expect(screen.getByRole("button", { name: /move up/i })).toBeEnabled()
    expect(screen.getByRole("button", { name: /move down/i })).toBeEnabled()
  })

  it("styles Delete commit and Delete branch as destructive", async () => {
    const user = userEvent.setup()
    renderWithTooltip(<CommitInspector model={singleBranch} commit={commit} {...handlers()} />)
    expect(screen.getByRole("button", { name: /delete commit/i })).toHaveClass("text-destructive")
    const deleteBranchItem = await openBranchMenuItem(user, /delete branch/i)
    expect(deleteBranchItem).toHaveClass("text-destructive")
  })

  it("shows a Rename branch item in the Branch menu", async () => {
    const user = userEvent.setup()
    renderWithTooltip(<CommitInspector model={singleBranch} commit={commit} {...handlers()} />)
    expect(await openBranchMenuItem(user, /rename branch/i)).toBeInTheDocument()
  })

  it("fires onChangeColor from the Branch menu", async () => {
    const user = userEvent.setup()
    const h = handlers()
    renderWithTooltip(<CommitInspector model={singleBranch} commit={commit} {...h} />)
    await user.click(screen.getByRole("button", { name: /^branch$/i }))
    await user.click(screen.getByRole("menuitem", { name: /change color/i }))
    expect(h.onChangeColor).toHaveBeenCalledOnce()
  })

  it("fires all handlers", async () => {
    const user = userEvent.setup()
    const h = handlers()
    renderWithTooltip(<CommitInspector model={multiBranch} commit={commit} {...h} />)

    await user.click(screen.getByRole("button", { name: /add commit/i }))
    await user.click(screen.getByRole("button", { name: /edit commit/i }))
    await user.click(screen.getByRole("button", { name: /move up/i }))
    await user.click(screen.getByRole("button", { name: /move down/i }))
    await user.click(screen.getByRole("button", { name: /delete commit/i }))

    await user.click(screen.getByRole("button", { name: /^branch$/i }))
    await user.click(screen.getByRole("menuitem", { name: /merge/i }))

    await user.click(screen.getByRole("button", { name: /^branch$/i }))
    await user.click(screen.getByRole("menuitem", { name: /rename branch/i }))

    await user.click(screen.getByRole("button", { name: /^branch$/i }))
    await user.click(screen.getByRole("menuitem", { name: /move branch left/i }))

    await user.click(screen.getByRole("button", { name: /^branch$/i }))
    await user.click(screen.getByRole("menuitem", { name: /move branch right/i }))

    await user.click(screen.getByRole("button", { name: /^branch$/i }))
    await user.click(screen.getByRole("menuitem", { name: /delete branch/i }))

    await user.click(screen.getByRole("button", { name: /deselect/i }))

    expect(h.onAddCommit).toHaveBeenCalledOnce()
    expect(h.onMerge).toHaveBeenCalledOnce()
    expect(h.onEdit).toHaveBeenCalledOnce()
    expect(h.onMoveUp).toHaveBeenCalledOnce()
    expect(h.onMoveDown).toHaveBeenCalledOnce()
    expect(h.onDelete).toHaveBeenCalledOnce()
    expect(h.onRenameBranch).toHaveBeenCalledOnce()
    expect(h.onDeleteBranch).toHaveBeenCalledOnce()
    expect(h.onDeselect).toHaveBeenCalledOnce()
    expect(h.onMoveBranchLeft).toHaveBeenCalledOnce()
    expect(h.onMoveBranchRight).toHaveBeenCalledOnce()
  })
})

describe("CommitInspector — move branch lane", () => {
  it("hides the move-branch items when there is only one branch", async () => {
    const user = userEvent.setup()
    renderWithTooltip(<CommitInspector model={singleBranch} commit={commit} {...handlers()} />)
    await user.click(screen.getByRole("button", { name: /^branch$/i }))
    expect(screen.queryByRole("menuitem", { name: /move branch/i })).not.toBeInTheDocument()
  })

  it("shows 'Move branch left'/'Move branch right' when vertical (multiple branches)", async () => {
    const user = userEvent.setup()
    renderWithTooltip(<CommitInspector model={multiBranch} commit={commit} {...handlers()} />)
    expect(await openBranchMenuItem(user, /move branch left/i)).toBeInTheDocument()
    expect(screen.getByRole("menuitem", { name: /move branch right/i })).toBeInTheDocument()
  })

  it("shows 'Move branch up'/'Move branch down' when horizontal", async () => {
    const user = userEvent.setup()
    const horizontalMulti = { ...multiBranch, orientation: "horizontal" as const }
    renderWithTooltip(<CommitInspector model={horizontalMulti} commit={commit} {...handlers()} />)
    expect(await openBranchMenuItem(user, /move branch up/i)).toBeInTheDocument()
    expect(screen.getByRole("menuitem", { name: /move branch down/i })).toBeInTheDocument()
    expect(screen.queryByRole("menuitem", { name: /move branch left/i })).not.toBeInTheDocument()
  })

  it("disables the move-left item when canMoveBranchLeft is false", async () => {
    const user = userEvent.setup()
    renderWithTooltip(
      <CommitInspector
        model={multiBranch}
        commit={commit}
        {...handlers({ canMoveBranchLeft: false })}
      />,
    )
    const item = await openBranchMenuItem(user, /move branch left/i)
    expect(item).toHaveAttribute("aria-disabled", "true")
  })

  it("disables the move-right item when canMoveBranchRight is false", async () => {
    const user = userEvent.setup()
    renderWithTooltip(
      <CommitInspector
        model={multiBranch}
        commit={commit}
        {...handlers({ canMoveBranchRight: false })}
      />,
    )
    const item = await openBranchMenuItem(user, /move branch right/i)
    expect(item).toHaveAttribute("aria-disabled", "true")
  })
})
