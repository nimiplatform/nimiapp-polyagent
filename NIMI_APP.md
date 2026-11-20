# PolyAgent

PolyAgent helps you research Polymarket markets, review an Agent's analysis and track strategies, orders and positions. Start with paper trading to explore the workflow without spending real funds.

## Get started

Open PolyAgent from Nimi Home and keep Nimi running. Appoint a Nimi Agent, scan markets and inspect the market rules and analysis before choosing a strategy.

- **Paper trading** uses a virtual ledger. Simulated fills and fees are assumptions, not exchange results.
- **Observation** reads a connected account without executing trades.
- **Live trading** sends real orders and must be enabled separately with a configured executor or wallet and explicit limits.

Relaunching does not automatically re-arm trading. Review the current mode and pending or uncertain actions before continuing. An accepted order is not necessarily filled or settled; stop and exit rules cannot guarantee a fill or limit the eventual loss.

## Data and requirements

Market and account access require the relevant external services. Nimi manages the Agent and AI resources; analysis follows its selected Local or Cloud configuration. Signing happens in the configured executor or wallet, and private keys are not placed in Agent prompts or the App ledger. PolyAgent currently runs as a Desktop App through Nimi Home; direct private-key import uses macOS Keychain on macOS, while paper trading runs on desktop without connecting a wallet or spending real funds.

This is an experimental research and trading tool. Review results yourself and use paper trading before considering live execution. For help, contact the App provider with the mode and error details, excluding account secrets.
