# gitgraph-studio

A visual builder for **Git branching diagrams** — lay out branches, commits, merges, tags,
and annotations and see them rendered as a clean SVG graph. Built with Vite, React 19,
TypeScript, and Tailwind.

**Live demo:** https://1andonlyweaver.github.io/gitgraph-studio/

## Credit & license

This is a modern derivative fork of
[**gitgraph-creator** by Samuel Monteiro](https://github.com/SamuelPinho/gitgraph-creator),
which is **MIT licensed**. This project rebuilds that idea on a current stack and adds new
features; it preserves the original MIT license and attribution — see
[`LICENSE`](LICENSE) (MIT © Samuel Monteiro) and [`NOTICE`](NOTICE).

## Features

- **Swimlane rendering** — branches as lanes, commits as rows; a branch's column is reused
  once it ends, so graphs stay compact
- **Merges & forks** — branches diverge from their creation point; merged branches end cleanly
- **Lineage colors** — branch colors are derived from the parent tree, so related branches
  share a color family
- **Tags & annotation note-chips** — commit messages, version tags, and distinct annotation chips
- **Graph warnings** — advisory structural checks (potential conflicts, stale/redundant/criss-cross
  merges, tangled lanes, unmerged/drifting branches, duplicate tags), toggleable per type
- **Editing** — add/edit/delete commits and branches, reorder, transpose orientation,
  undo/redo, light/dark themes

## Develop

```
npm install
npm run dev        # http://localhost:5173
npm run test       # Vitest, watch mode
npm run test:run   # Vitest, single run
npm run build      # production build → dist/
```

## Deploy

Pushing to `main` triggers [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml),
which builds the app and publishes `dist/` to GitHub Pages. The Vite `base` in
[`vite.config.ts`](vite.config.ts) is set to `/gitgraph-studio/` for the project-site subpath;
change it to `/` if you deploy to a user site or custom domain.

## License

MIT. This derivative preserves the original MIT license (© Samuel Monteiro). See [`LICENSE`](LICENSE).
