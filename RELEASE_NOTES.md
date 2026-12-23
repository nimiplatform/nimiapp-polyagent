## 0.1.2

- Strategy & Connections now shows what your Agent receives for each review. Alongside market data and rules, this includes the current mode, strategy settings and checks including exposure calculated from the ledger. If you choose a cloud model, this information may be sent to its provider.
- On macOS, the import form briefly handles your private key. Submitting clears the field and passes the key to the desktop app for storage in Keychain.
- On Windows, choose **External executor signing** to return from paper trading to a compatible executor already configured to sign automatically. Your saved Nimi connection stays selected, even if it is temporarily unavailable. Browser wallets also require a compatible executor. Private key import and the bundled trading service are available only on macOS.

## 0.1.1

- If a review stops, you can tell whether the Agent omitted the decision, submitted an invalid one, or could not save it to the ledger.
- Keep paper strategy drafts when the browser reconnects to the same account. Execution stays paused until you start it again.
- Review the market rules cited in archived decisions alongside quotes and policy snapshots. Incomplete paper reviews show why the Agent stopped.
- The browser supports paper trading. Live order execution requires the desktop setup.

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
