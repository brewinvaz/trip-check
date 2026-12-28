# Contributing

1. Start the app with `make up`. It needs Docker and nothing else.
2. Find or open an issue. Each feature or fix has one, labelled `core`, `extra` or `later`.
3. Make a branch named after the change, such as `feat/saved-stops` or `fix/lost-stop`.
4. When behaviour changes, change [docs/spec.md](docs/spec.md) in the same commit.
5. Commit often, one small thing at a time, as [Conventional Commits](https://www.conventionalcommits.org) with a scope: `fix(alerts): treat slow zones as a note`.
6. Run `make check`. GitHub runs the same on every pull request. The tests in `tests/notifier-rounds.test.ts` need a database, so they are skipped unless `DATABASE_URL` names a spare one.
7. Open a pull request that says what changed and why, with `Closes #N`. It is merged by rebase, which closes the issue.

Found a security problem? Please follow [SECURITY.md](SECURITY.md) instead of opening an issue.
