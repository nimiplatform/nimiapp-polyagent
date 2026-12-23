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

Paper trading works on macOS and Windows. The bundled trading service and private key import require macOS Keychain. On Windows, reading a real account or trading live requires a separate compatible executor connected through Nimi, even with a browser wallet. Your saved mode and connections are preserved.

If your Windows connection uses an external executor configured for automatic signing, select **External executor signing** (`外部执行器签名`) when returning from paper trading. Check the saved connection before you save. Saving does not start trading.

- **Paper Trading (Default)**: Uses live Polymarket market and order-book data against an isolated virtual ledger with no wallet required and no real funds spent. Simulated fills and fee estimates are modeled assumptions, not exchange executions.
- **Observation mode** uses an authorized connection to read real account balances and order statuses. In this mode the executor rejects trade submissions and financial writes.
- **Live Trading**: Must be enabled separately in **Strategy & Connections** after starting the executor, granting trading permissions, and explicitly confirming per-order and exposure limits. Live mode never inherits paper cash or paper orders.

Restarting the App or losing the Nimi session preserves your ledger but **always keeps trading stopped—it never automatically re-arms**. Review your active mode and any unconfirmed actions before starting again.

---

## Runtime, Models & Data Handling

- **Agent reviews** include the candidate market, settlement rules, order book snapshot, current mode and strategy settings, including per-order, per-event and total exposure limits. Your Agent also receives the entry checks, including eligibility, reasons, bid and ask prices, and exposure calculated from the current ledger (unsettled position costs plus funds reserved for pending buy orders). The Agent uses the model you select in Nimi. If you choose a cloud model, this information may be sent to its provider.
- **Market & Ledger Storage**: Public market listings, order books, and resolution data are read from Polymarket public services. Strategy settings, Agent decisions, and paper/live ledgers are stored in Nimi App managed storage on your PC.
- **Private key import and signing** are optional. During a one-time import on macOS, the form in the app briefly holds your signing key. When you submit, the form clears the field and passes the key to the desktop app for storage in Keychain. The app records the wallet and signer addresses, credential reference and import time. It does not put the private key in the ledger or send it to your Agent. You can also choose to confirm each signature in a browser wallet.
- **The bundled trading service** stores its credentials in macOS Keychain. It keeps submission journals and process locks in a local directory (default `~/.polyagent-executor/**`, configurable) without wallet private keys.

---

## Limitations & Risk Notice

- **Experimental Tool**: PolyAgent is an experimental research and trading assistant. It is not financial advice and makes no low-risk or profitability claims. High displayed prices are market observations, not guaranteed outcomes, and scheduled end times do not always match final resolution times.
- **Execution & Exit Bounds**: An accepted order is not necessarily filled or settled. Stop-loss and take-profit rules govern order submission and cannot guarantee fills or cap eventual loss. If a live submission result is unconfirmed, the engine halts new entries until you reconcile it.
- The browser workbench supports paper trading only. Real-money orders and redemption require your explicit setup on desktop and carry financial risk.
- **Support**: Report issues at [PolyAgent GitHub Issues](https://github.com/nimiplatform/nimiapp-polyagent/issues) with the active mode and error details—never include private keys, passphrases, or account credentials.
