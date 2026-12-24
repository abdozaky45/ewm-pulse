# Publishing to GitHub

A checklist for the first push. Work from top to bottom, because GitHub offers some settings only after
CI has run once.

## 1. Before the first push

Once the repository is public, assume that everything in its history has been copied.

- [ ] `git log --format='%an <%ae>' | sort -u` shows only names and addresses that may be public.
- [ ] The `secrets` check passes locally. Its command is in
      [ci.yml](../.github/workflows/ci.yml), or run `gitleaks git --redact` if you have gitleaks.
- [ ] `git status --ignored` shows no file you expected to be committed, and `.env` is listed as ignored.
- [ ] The owner is right in `.github/CODEOWNERS`, in `.github/ISSUE_TEMPLATE/feature.yml` and at the top
      of the README. All of them say `abdozaky45/ewm-pulse`.

## 2. Create the repository and push

With the [GitHub CLI](https://cli.github.com):

```sh
gh auth login
gh repo create ewm-pulse --public --source . --remote origin --push \
  --description "Warehouse operations dashboard built on SAP EWM OData APIs. Not affiliated with SAP SE."
gh repo edit --add-topic warehouse,sap-ewm,odata,dashboard,kpi,nestjs,prisma,react,typescript
```

Without it, create an **empty** public repository on GitHub, with no README, licence or `.gitignore`, and
then:

```sh
git remote add origin https://github.com/abdozaky45/ewm-pulse.git
git push --set-upstream origin main
```

Add the description and topics with the gear next to **About** on the repository's page.

- [ ] The repository is public and shows the README.
- [ ] It has a description and topics.
- [ ] In the **Actions** tab, all eight jobs of the first CI run pass.

## 3. Security settings

Under **Settings → Advanced Security**, check that each of these is enabled:

- [ ] **Private vulnerability reporting.** `SECURITY.md` and the bug report form send people there.
- [ ] **Dependabot alerts**
- [ ] **Secret Protection**, which is secret scanning
- [ ] **Push protection**, which rejects a push that contains a known kind of secret

Under **Settings → Actions → General**:

- [ ] Workflow permissions are **Read repository contents and packages permissions**. The workflow asks
      for no more.
- [ ] Workflows from first-time contributors need approval.

## 4. Protect `main`

Under **Settings → Branches**, add a classic branch protection rule for `main`.

- [ ] Turn on **Require status checks to pass before merging** and select all eight jobs: `quality`,
      `unit`, `contracts`, `integration`, `migrations`, `e2e`, `build` and `secrets`. If one is missing
      from the list, wait until it has run once.
- [ ] Leave **Allow force pushes** and **Allow deletions** off.

Two settings depend on how you work:

- **Do not allow bypassing the above settings.** Leave it off to keep committing directly to `main`: a new
  commit has no checks yet, so GitHub would reject the push. As the owner you may then push anyway, and CI
  tells you afterwards. Everyone else needs a pull request that passes. Turn it on when you want to use
  pull requests yourself.
- **Require a pull request before merging, with approvals.** Leave it off while you are the only
  maintainer, because nobody can approve their own pull request.

If a job is renamed, added or removed in `ci.yml`, change this list too. A required check that no longer
exists blocks every pull request.

## 5. Afterwards

- [ ] Open a small pull request. The template appears, you are asked for a review if someone else opened
      it, and all eight checks are marked **Required**.
- [ ] In **Insights → Dependency graph → Dependabot**, the first run for npm and for GitHub Actions
      succeeded.
- [ ] The badge in the README is green.
