# Contributing

Thanks for helping. AmanaPay handles money, so a few rules matter more than usual.

## Before you start

- Read `CLAUDE.md`: it is the project's rulebook (money as integer centimes, append-only
  double-entry ledger, idempotency, cards for deposits only, RIBs for withdrawals only, fraud
  checks before money moves, Bank of Algeria Instruction 06-2025). It describes all the AmanaPay
  repositories together; `repos/<name>` there means the sibling repository of that name.
- For a feature or anything touching money, compliance or the fraud model, open an issue first to
  agree on the approach.

## Pull requests

- Keep them focused, with tests. Money flows need tests that check the ledger balances.
- Run the checks listed in this repository's README (lint, type check, tests) and make them pass.
- Commit messages follow Conventional Commits, e.g. `feat(backend): ...`, `fix(pos): ...`.
- Never commit secrets, `.env` files, or real people's data: no real RIBs, card numbers, national
  ID numbers or phone numbers. Tests use synthetic data.
- By contributing you agree that your work is licensed under the Apache License 2.0 (see LICENSE).
