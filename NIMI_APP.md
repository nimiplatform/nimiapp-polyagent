# PolyAgent User Guide

Start in **Paper Trading** to review markets on Polymarket and test a strategy with virtual funds. Choose an existing Agent in **Strategy & Connections**. Use the Nimi button on the side for your account and connection.

In Nimi Home, choose a text model that supports tool calls for the appointed Agent. The Agent must save its decision before the strategy can act. If the review stops, check **Agent Decisions** and the **Order Ledger** before restarting. A chat reply alone cannot trigger an order.

---

## Core Features & Getting Started

1. **Launch from Nimi Home**: Keep Nimi Home and Runtime running on your primary PC (macOS Apple Silicon or Windows x64), then open PolyAgent from Nimi Home.
2. **Appoint an Agent & Set Bounds**: Open **Strategy & Connections** (`策略与连接`), choose an existing Nimi Agent, review the strategy parameters (entry price band, time-to-expiry window, minimum liquidity, maximum spread, per-order and total exposure ceilings, take-profit and stop-loss rules), and save.
3. **Scan & Inspect Markets**: In **Trading Desk** (`交易工作台`), click **Scan Markets** (`扫描市场`) to view near-deadline candidates, live bid/ask depth, 24-hour volume, deterministic eligibility checks, and full settlement rules.
4. **Run Paper Trading & Review Records**: Start the strategy in the default **Paper Trading** mode ($100 virtual cash). Eligible candidates are reviewed by your appointed Agent, saving the reasoning, order-book snapshot, and cited settlement rules under **Agent Decisions** (`Agent 决策`). Track active holdings in **Positions & Funds** (`持仓与资金`), audit fills and fee estimates in **Order Ledger** (`订单账本`), and export the full JSON ledger at any time.

---

## Three Operating Modes

- **Paper Trading (Default)**: Uses live Polymarket market and order-book data against an isolated virtual ledger with no wallet required and no real funds spent. Simulated fills and fee estimates are modeled assumptions, not exchange executions.
- **Observation Mode**: Connects to your local executor via Nimi Integration permissions (`integration.consume`) to read live account balances and order statuses while rejecting all trade submissions and financial writes.
- **Live Trading**: Must be enabled separately in **Strategy & Connections** after starting the executor, granting trading permissions, and explicitly confirming per-order and exposure limits. Live mode never inherits paper cash or paper orders.

Restarting the App or losing the Nimi session preserves your ledger but **always keeps trading stopped—it never automatically re-arms**. Review your active mode and any unconfirmed actions before starting again.

---

## Runtime, Models & Data Handling

- **Primary PC & AI Routing**: PolyAgent runs natively on your primary PC under Nimi Home supervision. Market reviews execute through your appointed Nimi Agent (`agent.work`), following whichever Local or Cloud model configuration is assigned to that Agent in Nimi. When using a Cloud model, the candidate market metadata, order-book snapshot, and settlement rules for that turn are sent to the configured provider.
- **Market & Ledger Storage**: Public market listings, order books, and resolution data are read from Polymarket public services. Strategy settings, Agent decisions, and paper/live ledgers are stored in Nimi App managed storage on your PC.
- **Executor & Key Custody**: When the optional local executor is enabled, submission journals and process locks are stored locally (default `~/.polyagent-executor/**`, configurable) without wallet private keys. On macOS, one-time imported signing keys and executor secrets are stored directly in macOS Keychain; private keys never enter the renderer, Agent prompts, or App ledger. You may also choose interactive signing through an EIP-1193/EIP-6963 browser wallet.

---

## Limitations & Risk Notice

- **Experimental Tool**: PolyAgent is an experimental research and trading assistant. It is not financial advice and makes no low-risk or profitability claims. High displayed prices are market observations, not guaranteed outcomes, and scheduled end times do not always match final resolution times.
- **Execution & Exit Bounds**: An accepted order is not necessarily filled or settled. Stop-loss and take-profit rules govern order submission and cannot guarantee fills or cap eventual loss. If a live submission result is unconfirmed, the engine halts new entries until you reconcile it.
- **Platform & Web Status**: Direct system Keychain private-key import is specific to macOS; Windows desktop supports Paper Trading and interactive browser-wallet signing with a configured executor. Real-money order placement and redemption remain user-enabled actions at your own risk. No publicly hosted Web edition is currently published.
- **Support**: Report issues at [PolyAgent GitHub Issues](https://github.com/nimiplatform/nimiapp-polyagent/issues) with the active mode and error details—never include private keys, passphrases, or account credentials.
