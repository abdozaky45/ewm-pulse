# Security policy

## Supported versions

ewm-pulse has no releases yet. Only the latest commit on `main` is supported.

## Reporting a vulnerability

Please don't open a public issue for a security problem. Use GitHub's private reporting instead: open
the repository's **Security** tab and choose **Report a vulnerability**.

Include what you found, how to reproduce it and what an attacker could do with it. This is a personal
project, so responses are best effort.

## Never commit secrets

- Keep real values in `.env`, which Git ignores. Only `.env.example` is committed, and it never holds
  real values.
- Never commit API keys, passwords, tokens, connection strings or certificates, including in tests,
  documentation and screenshots.
- Never commit data from a real warehouse or SAP system. Use synthetic data.
- The SAP API key belongs to the API only. Never expose it to the web app.

CI looks for secrets in every commit, but it recognises only common kinds.

If you commit a secret by mistake, revoke or rotate it straight away. Deleting it in a later commit is
not enough, because it stays in the Git history.
