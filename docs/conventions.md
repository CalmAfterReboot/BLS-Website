# Change and naming conventions

One convention for branches, commits, pull requests and the references to them on the site.

## Pull request and commit titles

`type(scope): summary`, after [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/).

- **type**: `feat` (new capability), `fix` (defect), `docs`, `refactor`, `test`, `ci`, `build`, `chore`. Security fixes are `fix(security)` or `fix(<scope>)` with the risk in the body.
- **scope**: the area changed, in lower case: `architecture`, `members`, `auth`, `nav`, `platform`, `gateway`, `litellm`, `terraform`, `ci`, `design`.
- **summary**: imperative, lower case, no full stop, at most 72 characters. Say what changes, not why it matters to a reader.
- A breaking change adds `!` after the scope and a `BREAKING CHANGE:` line in the body.

Examples: `feat(architecture): add platform design page`, `fix(gateway): fail closed when the API key is missing`.

## Branch names

`<type>/<short-topic>`, for example `feat/architecture-tab`, `fix/gateway-keys`.

## Pull request body

Same headings, in this order. Leave a heading out only when it has nothing to say.

1. **Summary**: what changes, in two or three sentences.
2. **Changes**: the files or components touched, as a list.
3. **Verification**: what was run and the result (build, tests, scans, manual checks).
4. **Risk and rollback**: what could break and how to undo it.
5. **References**: related changes and decisions.

## References

- Pull request in another repo: `BLS-platform#41`. Same repo: `#41`.
- Architecture decision record: `ADR-028` (number from `docs/adr/` in BLS-platform; never reused).
- Design decision on the Architecture page: `D-01` to `D-23` (stable; a retired decision keeps its number).
- Design step: `Step 1` to `Step 10`.

## Status words

Used on the site and in pull request bodies, with one meaning each.

| Word | Meaning |
| --- | --- |
| Running | Deployed and in use today. |
| In review | A pull request exists and is not merged. |
| In progress | Partly merged; the rest is in review. |
| Planned | In the design, no code yet. |
| Proven | Running, with a dated run record in `docs/runs/`. |
