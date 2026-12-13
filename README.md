# CENTRAL Bankr Skills — the one-cent alpha desk, as skills

Four [Bankr](https://bankr.bot) skills that pay for [Blockchain IQ](https://www.blockchainiq.co/agents) market data over [x402](https://x402.org) (USDC on Base, no account, no API key) — behind a pre-sign firewall, a counterparty guard, and a hash-chained spend ledger. Built for the Blockchain IQ Happy Holidays Build Contest, **Bankr skills package slot**.

Most skill packages are three bare wrappers. CENTRAL prices the question before it spends a cent, refuses redirected or repriced payment terms before signing, checks the payee against Circle's blacklist, and keeps an auditable receipt for every call.

## Judge quickstart (2 minutes)

```bash
git clone <this-repo> && cd central-bankr-skills
npm install
npm run dry-run        # FREE: verifies live x402 terms + guard, pays $0
```

One paid call ($0.01, needs a dedicated wallet with a few cents of USDC on Base — no ETH, settlement is gasless EIP-3009):

```bash
X402_PRIVATE_KEY=0x... npm run brief
```

## The four skills

| Skill | Price | What it buys | Command |
|---|---|---|---|
| [`morning-brief`](skills/morning-brief/SKILL.md) | $0.01 | BTC/ETH/SOL/XRP prices + moves, next-48h events, risk flags | `npm run brief` |
| [`event-risk-gate`](skills/event-risk-gate/SKILL.md) | $0.05 | 7-day event-risk calendar scored for market impact — pre-trade gate | `npm run event-risk` |
| [`stablecoin-watch`](skills/stablecoin-watch/SKILL.md) | $0.02 | Circle USDC/EURC supply across Ethereum/Base/Arbitrum — dry-powder gauge | `npm run stablecoins` |
| [`budget-desk`](skills/budget-desk/SKILL.md) | $0.01–$0.10 | Planner: prices the question across 6 catalog resources, buys only what earns its cents | `npm run desk -- "your question"` |

Each skill is a standard Bankr skill folder (`SKILL.md` with frontmatter + `catalog.json`) sharing one TypeScript payment core in `src/`.

## Safety stack (every skill, before any signature)

1. **Pre-sign firewall** (`src/firewall.ts`) — payee pinned to Blockchain IQ `0x617dA9383fbA67e86137BC4924b8b7E400fB7C9e`, asset pinned to Base USDC, network `eip155:8453`, scheme `exact`, price-spike refusal above catalog. Checked on the probe **and** inside the signing fetch (anti-TOCTOU).
2. **Counterparty guard** (`src/guard.ts`) — Circle blacklist + USDC pause check via read-only `eth_call`; HOLD blocks signing, RPC failure = CAUTION.
3. **Spend caps** — per-call `BIQ_MAX_SPEND_USD` (default $0.06) + session `BIQ_SESSION_BUDGET_USD` (default $0.25), enforced pre-sign.
4. **Anti-burn cache** (`src/cache.ts`) — repeat call within 5 min served at $0.
5. **Hash-chained ledger** (`src/ledger.ts`) — every call + settlement tx hash; tampering detectable, receipt ends "chain verified".
6. **Injection framing** (`src/framing.ts`) — paid payloads screened for prompt-injection patterns, flagged with JSON path.

Retry policy: only the unpaid probe retries. Nothing retries after a signature — that could double-pay.

## Demo (real dry-run output, $0 paid)

```
$ BIQ_DRY_RUN=1 npm run desk -- "stablecoin supply and event risk this week"
[plan] Worth $0.08: Market brief ($0.01), Circle USDC and EURC snapshot ($0.02),
       Event risk calendar ($0.05). Skipping 3 resources that would not change the answer.
[skip] calendar: desk limit of 3 paid calls per question
[skip] market-cap: question does not call for it
[skip] x402-market: question does not call for it
... three calls quoted $0.01 / $0.02 / $0.05, guard PROCEED each ...
[ledger] 3 calls · quoted $0.0800 · paid $0.0000 · budget $0.25 · chain verified
```

## Tests

```bash
npm test          # 6 tests: skill format, firewall refusals, ledger tamper, planner, framing
npm run typecheck # tsc --noEmit, clean
```

## Layout

```
skills/<name>/SKILL.md + catalog.json   # Bankr skill folders
scripts/<name>.ts                       # runnable entry per skill
src/runner.ts                           # shared session: budget, ledger, cache
src/biq.ts                              # x402 payment core (probe → firewall → guard → sign)
src/firewall.ts guard.ts framing.ts cache.ts ledger.ts planner.ts catalog.ts
test/skills.test.ts
```

## Security notes

- Key comes only from `X402_PRIVATE_KEY` env; never logged, never committed (`.env` gitignored). Use a dedicated small-balance wallet.
- No secrets in this repo; dry-run mode needs no key at all.

MIT licensed. Data: Blockchain IQ. Payments: x402 exact scheme, USDC on Base.
