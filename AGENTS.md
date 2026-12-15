# AGENTS.md

Instructions for an AI agent (or a person) verifying this project.

## The one command

```bash
cd app && npm install && npm run dev
```

Then open http://localhost:3000. The app talks to contracts already deployed on Stellar testnet; no keys,
env vars or accounts are needed.

## Verify it end to end in the browser

1. Go to `/app` and click **Try it instantly**. A guest keypair is created in `localStorage`
   (`ajo.guest.secret`) and funded by Friendbot.
2. Click **Get 1,000 demo USDC**. A toast links to the transaction on stellar.expert.
3. Click **Start a circle**, set **Members** to 2, keep **Demo** (2-minute rounds), and click **Create circle**.
   You sign two transactions automatically (create, then the auto-debit allowance) and land on `/app/circle/<id>`.
4. Fill the second seat. Either open the same URL in a separate browser profile and join with a second guest
   wallet, or from the repo root run:

   ```bash
   source deployments.testnet.env
   stellar keys generate bayo --network testnet --fund 2>/dev/null || true
   B=$(stellar keys address bayo)
   stellar contract invoke --id $USDC --source bayo --network testnet -- faucet --to $B --amount 10000000000
   stellar contract invoke --id $AJO --source bayo --network testnet -- join --id <id> --member $B
   ```

   Without an allowance, bayo's contribution is taken from collateral and recorded as a miss, which is
   also worth seeing.
5. Wait for the countdown, then click **Settle round 1**. The pot goes to the first member in the drawn order.

## Verify without a browser

```bash
cargo test                     # 9 contract tests
bash scripts/demo-cycle.sh     # a full 3-member circle on testnet, ~2 minutes
```

`TESTNET.md` lists transactions from a completed run.

## Layout

- `contracts/ajo/src/lib.rs`: the contract. `contracts/ajo/src/test.rs`: its tests.
- `contracts/demo-usdc`: demo SEP-41 token with a faucet (testnet only).
- `app/src/lib/stellar.ts`: wallet connection, contract calls, and the `mget` helper (the SDK returns
  Soroban maps as `[key, value][]`).
- `app/src/contracts/*.ts`: generated with `stellar contract bindings typescript`; don't edit by hand.
- `app/src/app/page.tsx`: the landing page. `app/src/app/app/**`: the app.

## Conventions

- Icons come from `app/src/components/Icon.tsx` (custom). Do not add an icon library.
- Amounts are `i128` in 7-decimal units (`toUnits`, `fmtUsdc` in `stellar.ts`).
- Never commit secrets. The guest wallet secret lives only in the browser.
