## 0.1.1 · Bilingual Storefront & Agent Review Improvements

- Added bilingual storefront presentation (`metadata.storefront`), Chinese and English user guides (`NIMI_APP.md`, `NIMI_APP.en.md`), category/tags/highlights, and 16:9 product screenshots for Nimi Home and Catalog discovery.
- Resolved Agent settlement-rule citations directly from the evaluated market's numbered rules so archived decisions display verbatim rule excerpts alongside quote and policy snapshots.
- Surfaced the Agent Work terminal failure reason when a paper-trading review does not complete cleanly.
- Updated App Tools to `0.16.0-rc.12` (managed release workflow includes shared `*-storefront-media.zip` aggregation) and aligned with the Nimi 0.24 desktop runtime baseline.

## 0.1.0 · Published platform dependencies

Uses public npm SDK 0.21.0, Kit/native 0.19.3, App Tools 0.12.1 and nimi-coding 0.6.5 with frozen registry lockfiles. Local Nimi tarball overrides are removed; Desktop-supervised development and installed Apps use the same published carrier.

# PolyAgent 0.1.0 — development

- Standalone Nimi-supervised App with protected Agent work, storage, Activity and Integration.
- Near-deadline high-price strategy with exposure limits, observed-book simulation, reconciliation, exits and final-outcome settlement.
- Three choices: paper trading, imported Keychain key, or interactive browser-wallet signing through a matching Polymarket executor.
- One-use browser connection links, verified signer identity, explicit wallet confirmation, session expiry and no signer fallback.
- Authenticated observation mode, explicit Keychain configuration import, per-venue prediction approvals and durable single-round purchase limits.
- Trading starts stopped and remains stopped after restart or session invalidation.

Experimental development build. Simulation, live trading, installation, public release and profitability are separate claims.

## App-managed executor lifecycle

Settings now controls the local service: observation start, explicitly confirmed live enablement, return to observation and stop. The same service is bundled into the Electron Host; the CLI remains a developer tool. Nimi continues to own Integration permissions and calls. App exit/session invalidation stops the service, and restarts never restore live mode. Existing account configuration and trading journals are preserved. Real observation and stop/restart acceptance passed; actual financial execution remains user-run and unverified.

## Recovery fixes

- Stopping remains effective when ledger storage fails or an older save finishes late; executor shutdown is attempted independently.
- Submissions refused before dispatch keep a durable terminal receipt so the App can reconcile them after a lost response.
- Direct redemption recovery checks the saved transaction identity and all required transactions before settling the ledger. An unrelated successful transaction cannot confirm a redemption.
