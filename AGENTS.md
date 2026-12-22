# PolyAgent

This is an independent, experimental Nimi App. The user has authorized the complete automatic Polymarket trading workflow and product decisions. Current automated acceptance is paper trading and authenticated observation. CLOB authentication and account reads are authorized; never sign orders/transactions, place real orders, fund a wallet or redeem real positions in agent-run acceptance. User-executed live steps remain separate.

- Use the installed project-local App Tools lifecycle. Nimi auth, Agent work, App storage, Activity and Integration go through public SDK/Kit services in the supervised Electron Host.
- PolyAgent owns strategy, orders, portfolio, accounting, scheduling and recovery. External Polymarket signing belongs to the explicitly configured executor; private keys never enter the renderer, model or App ledger.
- Preserve genuine uncertainty. Accepted, filled, settled, simulated and unconfirmed are different facts. Never retry an unknown external write automatically.
- Code is under `src/polyagent`, Host under `src-electron`, and the MCP executor under `src-executor`. Use focused tests plus typecheck/build. Real App verification uses its exact Desktop-supervised CDP target.
- Keep local output under `.nimi/local`. Do not publish, push or spend funds as a verification shortcut.
- Read PRODUCT.md for the accepted scope and README.md for commands and actual acceptance status.

<!-- nimicoding:managed:agents:start -->
# Nimi Coding Managed Block

- Canonical product authority lives under `.nimi/spec/**` (`*.authority.yaml` or `*.authority.md` only). Keep derived and local verification output under `.nimi/local/**`; it is never product authority.
- Invoke the pinned project-local CLI as `pnpm exec nimicoding` from the repository root (never a global `nimicoding` binary in `PATH`). Routine implementation against settled contracts needs no authority call; query on demand when editing `.nimi/spec/**` or resolving an authority, ownership, static-dependency, or explicit-link question.
- Before editing authority, running authority or code queries, or adding `@nimi-authority` markers, read `.nimi/methodology/authority-authoring.yaml` on demand for full commands, budgets, boundaries, and examples.
- After editing `.nimi/spec/**`, run `pnpm exec nimicoding authority fmt` on each changed file, then `pnpm exec nimicoding authority check .nimi/spec` on the complete canonical root. Refused, missing, or incomplete results supply no usable context; pause only decisions that depend on them.
<!-- nimicoding:managed:agents:end -->

<!-- nimi-app:managed:start -->
## Nimi App development

- For Nimi feasibility, integration, upgrades, Home introductions, verification or release, use the [App lifecycle guide](.agents/skills/nimi-app-lifecycle/SKILL.md) and the relevant scenario. Follow this App's own guides for business tasks.
- Keep the user's scope and decisions. Audits and plans deliver evidence and recommendations. Implement only when authorized. Recheck earlier assumptions if inputs change.
- `nimi.app.yaml` v2 declares intent. `package.json` supplies the version. Preserve the App's Host, product logic, accounts, registry ranges and licenses. Use the public SDK and App Shell for Nimi access.
- **Keep integration non-intrusive and ownership clear**: Nimi Center (`<nimi-shell>`) owns sign-in, PC connection status, transient reconnect notices and model selection. Mount `<nimi-shell>` as an empty sibling (never wrap the App root) and gate Nimi actions on demand with `requireNimiRuntime()`. Do not add persistent Nimi status bars, connection badges or optional-slot nags to App headers, sidebars or onboarding. Unauthenticated usage, draft lifecycle and local/managed storage strategy belong strictly to the App, not Nimi.
- Keep the English Home introduction in `NIMI_APP.md` and translations in `NIMI_APP.<lang>.md` for other languages. Keep App-specific instructions outside this managed block and the lifecycle skill directory.
- Verify the actual user outcome. Report command checks separately and mark relevant unrun paths `NOT-VERIFIED` with their impact.
<!-- nimi-app:managed:end -->
