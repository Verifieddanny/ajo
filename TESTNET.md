# Testnet deployment

| | |
|---|---|
| Ajo contract | [`CDO2FOVNWPZ7ZMYRZBGOXVHMF4QPHO3X3RC2WGIZ2QR3O6XIUF75WOHM`](https://stellar.expert/explorer/testnet/contract/CDO2FOVNWPZ7ZMYRZBGOXVHMF4QPHO3X3RC2WGIZ2QR3O6XIUF75WOHM) |
| Demo USDC (SEP-41, OpenZeppelin `stellar-tokens`, public faucet) | [`CB5W6S2I4YIWA73DPXKJJY4JQ4XD5QM5OCGJW7V6XLPCRRLHKZD3IOFT`](https://stellar.expert/explorer/testnet/contract/CB5W6S2I4YIWA73DPXKJJY4JQ4XD5QM5OCGJW7V6XLPCRRLHKZD3IOFT) |

## A full circle, run with `scripts/demo-cycle.sh`

Circle 0, "Yaba Ajo": 3 members, 50 USDC a round, 50 USDC collateral, 20-second rounds.
Nobody called `contribute`: every payment was pulled by the auto-debit allowance inside `settle`.

| Step | Transaction |
|---|---|
| Round 1 settled: 3 auto-debits, 150 USDC paid out | [0f375252…](https://stellar.expert/explorer/testnet/tx/0f37525202e4a6c93b5efbd8862331dedd4c8fc05f5cdd70aa5e0698eaabb798) |
| Round 2 settled | [e3e27376…](https://stellar.expert/explorer/testnet/tx/e3e27376f9b008d4bc057be4d1d2168f683af68bc35e7ed934990b9af134f8b4) |
| Round 3 settled, collateral returned, circle finished | [f6f62636…](https://stellar.expert/explorer/testnet/tx/f6f626365fdc35c6ea4e1246c6fbb18f1a027f0dee664a827c59cfad87d62619) |

Final state: 450 USDC paid out in total, every member's collateral returned, and each member's on-chain
reputation shows `completed: 1, missed: 0, contributed: 150 USDC`.
