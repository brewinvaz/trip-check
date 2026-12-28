# Working on Trip Check

- `docs/spec.md` says how the app behaves. When behaviour changes, change the spec in the same commit.
- The server draws every screen with its data, and the browser only refreshes it, so nothing jumps. Pages load through `first()` and pass `initial` to `useLive`.
- TypeScript only, strict. No server actions: the browser uses the JSON routes in `app/api`.
- Next.js here is newer than most training data. Check `node_modules/next/dist/docs/` when unsure.
- Run `make check` before pushing. Fix what Biome finds, and don't switch its rules off.
- The database only gains tables and columns (`lib/server/schema.ts`).
- People see Toronto time, always (`lib/time.ts`).
- Old data never looks live. Every live answer carries a `FeedStatus`.
- Screens are built from `components/ui.tsx`. Buses are red and streetcars blue. Teal is the main button and whatever is selected. Solid red only deletes, and Cancel has a red outline. No coloured left edges.
- Ask for location or notifications only after a tap.

## Commits and pull requests

- The author is always `Brewin Vaz <brewinvaz@users.noreply.github.com>`, and no other email address goes in the repo.
- Conventional Commits with a scope, such as `feat(commutes): show the verdict`. No co-author or "Generated with" lines, and no session links.
- One branch and one pull request for each feature or fix, with `Closes #N`. Merge by rebase, and never rewrite `main`.
- Never commit keys, `.env` files or timetable downloads.
