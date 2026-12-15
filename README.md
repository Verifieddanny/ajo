# Ajo: save together, nobody holds the money

![Ajo: Save together. Nobody holds the money.](app/public/og.png)

**Live (Stellar testnet):** https://ajo-demo.vercel.app

**Ajo** runs rotating savings circles (ajo, esusu, susu, chama, tontine) on Stellar.
A small group pays the same amount every round and each round one member takes the whole pot.
Ajo puts the pot in a Soroban contract instead of a collector's handbag:

- **Contributions auto-debit.** Each member gives the contract a capped USDC allowance, and
  `settle` pulls every payment in one transaction. Nobody has to chase anyone.
- **Collateral covers misses.** Members lock a deposit to join. If an auto-debit fails, that round is paid from
  the deposit, so the person whose turn it is still gets the full pot.
- **The payout order is drawn on-chain** with Soroban's PRNG when the last seat fills, so the creator can't put
  themselves first.
- **Anyone can settle a round** once it's due: a member, a keeper bot or an agent. No collector.
- **Every member builds a savings record** (`completed`, `missed`, `contributed`) tied to their wallet, not to an app.

Built during **Stellar Hacks: Full Orbit** (Dec 2026). Everything in this repo was written during the hackathon.

| | |
|---|---|
| Ajo contract (testnet) | [`CDO2FOVNWPZ7ZMYRZBGOXVHMF4QPHO3X3RC2WGIZ2QR3O6XIUF75WOHM`](https://stellar.expert/explorer/testnet/contract/CDO2FOVNWPZ7ZMYRZBGOXVHMF4QPHO3X3RC2WGIZ2QR3O6XIUF75WOHM) |
| Demo USDC (testnet) | [`CB5W6S2I4YIWA73DPXKJJY4JQ4XD5QM5OCGJW7V6XLPCRRLHKZD3IOFT`](https://stellar.expert/explorer/testnet/contract/CB5W6S2I4YIWA73DPXKJJY4JQ4XD5QM5OCGJW7V6XLPCRRLHKZD3IOFT) |
| Verified transactions | [TESTNET.md](TESTNET.md): a full 3-member circle, every payment auto-debited |

## Who it's for

People who already save in an ajo: market traders, artisans, office workers and students in Lagos and across
West Africa, and the diaspora versions of the same thing everywhere. They don't need convincing that rotating
savings work. What breaks it is trust: the collector holds everyone's money, someone always pays late, and a
member's years of paying on time live only in one person's memory. Ajo fixes those three things and keeps
everything else the same.

Why Stellar: USDC is native, a round settles in one ~5-second transaction, and fees are a fraction of a cent, so
small weekly amounts still make sense.

## How it works

```mermaid
sequenceDiagram
    participant C as Creator
    participant M as Members
    participant A as Ajo contract
    participant T as USDC token
    participant K as Anyone (keeper)

    C->>A: create(name, token, contribution, collateral, size, period)
    A->>T: transfer collateral from creator
    M->>A: join(id)
    A->>T: transfer collateral from member
    M->>T: approve(Ajo, contribution × rounds)
    Note over A: last seat fills: payout order shuffled on-chain, round 1 due after one period
    K->>A: settle(id) once the round is due
    loop each member who hasn't paid this round
        A->>T: transfer_from(member → Ajo)  (auto-debit)
        alt allowance or balance missing
            A->>A: take it from the member's collateral, record a miss
        end
    end
    A->>T: transfer pot to this round's member
    Note over A: after the last round: collateral returned, reputation updated
```

## What's in the repo

| Path | What it is |
|---|---|
| `contracts/ajo` | The Ajo Soroban contract (Rust, `soroban-sdk` 28) and its tests |
| `contracts/demo-usdc` | A SEP-41 demo token built on OpenZeppelin `stellar-tokens` 0.8, with a capped public `faucet` so anyone can try Ajo without a trustline. **It is not real USDC.** |
| `scripts/demo-cycle.sh` | Runs a complete 3-member circle on testnet from the CLI, with real transactions |
| `app` | The web app (Next.js 16, React 19, Tailwind 4, GSAP, Lenis, `@stellar/stellar-sdk`, Varial wallet via `@stellar/freighter-api`). Typed contract clients in `app/src/contracts` are generated with `stellar contract bindings typescript` |

## How to run

Requirements: Node 20+, and for the contracts Rust with the `wasm32v1-none` target plus the
[Stellar CLI](https://developers.stellar.org/docs/tools/cli) (`brew install stellar-cli`).

**The web app** (talks to the deployed testnet contracts, no setup needed):

```bash
cd app && npm install && npm run dev
```

Open http://localhost:3000, click **Open app**, then **Try it instantly**. That creates a guest testnet wallet
in your browser and funds it with Friendbot. Use **Get 1,000 demo USDC**, then start a circle with the
**Demo** frequency (2-minute rounds). To fill the circle, open the invite link in a second browser profile (or a
private window) and join with another guest wallet. The Varial wallet (formerly Freighter) on Testnet works too.

**Contract tests:**

```bash
cargo test
```

**A full circle on testnet from the command line** (creates/funds keys `ada`, `bayo`, `chi` if needed):

```bash
bash scripts/demo-cycle.sh
```

**Deploy your own copy:**

```bash
stellar keys generate me --network testnet --fund
stellar contract build
stellar contract deploy --wasm target/wasm32v1-none/release/demo_usdc.wasm --source me --network testnet
stellar contract deploy --wasm target/wasm32v1-none/release/ajo.wasm --source me --network testnet
```

Then put the two contract IDs in `deployments.testnet.env` (for the script) and `app/.env.local`
(see `app/.env.example`).

## Contract API

| Function | Who | What it does |
|---|---|---|
| `create(creator, name, token, contribution, collateral, size, period) -> u32` | creator | Creates a circle and joins it (locks collateral). `size` 2–20. |
| `join(id, member)` | member | Locks collateral. When the last seat fills, shuffles the payout order and starts round 1. |
| `leave(id, member)` | member | Before the circle starts: leave and get collateral back. |
| `contribute(id, member)` | member | Pay this round now instead of waiting for the auto-debit. |
| `settle(id) -> i128` | anyone | Once due: collect missing payments (allowance, then collateral), pay the pot, advance the round. Returns the pot paid. |
| `circle(id)`, `count()`, `reputation(who)` | read | State and a member's savings record. |

Errors: `NotFound 1`, `InvalidParams 2`, `NotOpen 3`, `NotActive 4`, `AlreadyMember 5`, `NotMember 6`, `Full 7`,
`AlreadyPaid 8`, `NotDue 9`.

## Honest status

Done and verified on testnet: creating, joining, leaving, auto-debit, collateral cover for misses, settling,
payouts, collateral refunds and reputation. The web app does all of these with the Varial wallet (formerly Freighter) or a guest wallet.

Not done yet:

- **Testnet only, with a demo USDC token.** The contract accepts any SEP-41 token, including Circle's USDC, but
  it has not been audited and must not hold real money.
- **The auto-debit uses a token allowance**, which works with every wallet today. A smart-account policy
  (delegated auth limited to "this circle, this amount, this often") would be tighter; it's the next step.
- **Payout-order randomness** uses Soroban's PRNG, which is fine for fairness between friends but is not a
  secure randomness beacon.
- **A member who has already been paid and then stops paying** loses their collateral, but if the collateral is
  smaller than the remaining rounds, later recipients get a smaller pot. Setting collateral to a full round's
  contribution is the default in the app; a stricter version would lock more from early recipients.
- The landing page's chat bubbles and the "Ngozi" savings record are illustrations, not real users.

## Credits

Photography for the landing page was AI-generated for this project. Fonts: Bricolage Grotesque, Geist,
Geist Mono and Caveat (Google Fonts). Icons are drawn by hand for Ajo. The demo token uses OpenZeppelin's
`stellar-tokens` (MIT).
