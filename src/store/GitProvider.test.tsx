import { act, render, renderHook, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { GitProvider, useGit } from "./GitProvider"

describe("GitProvider / useGit", () => {
  it("provides the seeded model", () => {
    const { result } = renderHook(() => useGit(), { wrapper: GitProvider })
    expect(result.current.model.commits).toHaveLength(1)
    expect(result.current.model.branches[0].name).toBe("main")
  })

  it("dispatch updates the model", () => {
    const { result } = renderHook(() => useGit(), { wrapper: GitProvider })
    act(() => {
      result.current.dispatch({
        type: "CREATE_BRANCH",
        input: { branchName: "feature", fromCommitId: "c1", firstCommitMessage: "x" },
      })
    })
    expect(result.current.model.branches.map((b) => b.name)).toEqual(["main", "feature"])
  })

  it("canUndo flips false -> true after an edit and back after undo", () => {
    const { result } = renderHook(() => useGit(), { wrapper: GitProvider })
    expect(result.current.canUndo).toBe(false)
    expect(result.current.canRedo).toBe(false)

    act(() => {
      result.current.dispatch({
        type: "CREATE_BRANCH",
        input: { branchName: "feature", fromCommitId: "c1", firstCommitMessage: "x" },
      })
    })
    expect(result.current.canUndo).toBe(true)
    expect(result.current.canRedo).toBe(false)

    act(() => {
      result.current.dispatch({ type: "UNDO" })
    })
    expect(result.current.canUndo).toBe(false)
    expect(result.current.canRedo).toBe(true)
    expect(result.current.model.branches.map((b) => b.name)).toEqual(["main"])
  })

  it("throws when useGit is used outside a provider", () => {
    function Bad() {
      useGit()
      return null
    }
    expect(() => render(<Bad />)).toThrow(/GitProvider/)
    screen.queryAllByText("") // no-op to keep screen import used
  })
})
