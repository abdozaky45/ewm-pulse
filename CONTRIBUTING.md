# Contributing

Thanks for your interest in ewm-pulse. The project is at an early stage, so please open an issue
before starting anything large.

## Setup

Follow [Getting started](README.md#getting-started) in the README, then run `pnpm check`.

`pnpm install` also sets up the Git hooks. They lint and format staged files and check the commit
message. If [gitleaks](https://github.com/gitleaks/gitleaks#installing) is installed, they also look for
secrets in what you are about to commit. That is optional, because CI looks for them in every commit.

## Workflow

`main` is the only branch in this repository. If you are contributing from outside, fork the
repository and open a pull request against `main`.

## Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org), and keep each commit to one logical
change.

```
<type>(<optional scope>): <summary>
```

| Type       | Use for                                     |
| ---------- | ------------------------------------------- |
| `feat`     | New behaviour                               |
| `fix`      | A bug fix                                   |
| `docs`     | Documentation only                          |
| `refactor` | A code change that keeps behaviour the same |
| `test`     | Tests only                                  |
| `build`    | Dependencies, build or workspace setup      |
| `ci`       | CI configuration                            |
| `chore`    | Anything else                               |

For example: `feat(api): add health endpoint`.

## Pull request checklist

- [ ] The change does one thing, and the description explains why.
- [ ] `pnpm check` passes.
- [ ] New behaviour has tests, and bug fixes have a test that failed before the fix.
- [ ] Documentation is updated if behaviour, setup or architecture changed.
- [ ] Every new dependency is used in this change.
- [ ] There are no secrets, real warehouse data or company-specific names, including in tests and
      screenshots.

Significant technical decisions get a short record in [docs/decisions](docs/decisions).
