"use client";

import { Keypair, TransactionBuilder, rpc } from "@stellar/stellar-sdk";
import * as freighter from "@stellar/freighter-api";
import { Client as AjoClient, type Circle, type Reputation } from "@/contracts/ajo";
import { Client as UsdcClient } from "@/contracts/demo-usdc";

import { AJO_ID, EXPLORER, NETWORK_PASSPHRASE, RPC_URL, USDC_ID } from "./config";
export { AJO_ID, EXPLORER, NETWORK_PASSPHRASE, RPC_URL, USDC_ID };

/** USDC has 7 decimals on Stellar. */
export const UNIT = 10_000_000n;
export const toUnits = (usdc: number) => BigInt(Math.round(usdc * 1e7));
export const fromUnits = (v: bigint | number) => Number(v) / 1e7;
export const fmtUsdc = (v: bigint | number, digits = 2) =>
  fromUnits(v).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const server = new rpc.Server(RPC_URL);

// ---------------------------------------------------------------- wallets

export type WalletKind = "freighter" | "guest";
export interface Wallet {
  kind: WalletKind;
  address: string;
  sign: (xdr: string) => Promise<string>;
}

const GUEST_KEY = "ajo.guest.secret";

/** A throwaway testnet keypair kept in this browser, funded by Friendbot. */
export async function connectGuest(): Promise<Wallet> {
  let secret = localStorage.getItem(GUEST_KEY);
  let fresh = false;
  if (!secret) {
    secret = Keypair.random().secret();
    localStorage.setItem(GUEST_KEY, secret);
    fresh = true;
  }
  const kp = Keypair.fromSecret(secret);
  if (fresh) await fundWithFriendbot(kp.publicKey());
  return {
    kind: "guest",
    address: kp.publicKey(),
    sign: async (xdr) => {
      const tx = TransactionBuilder.fromXDR(xdr, NETWORK_PASSPHRASE);
      tx.sign(kp);
      return tx.toXDR();
    },
  };
}

export function forgetGuest() {
  localStorage.removeItem(GUEST_KEY);
}

export async function fundWithFriendbot(address: string) {
  const r = await fetch(`https://friendbot.stellar.org/?addr=${encodeURIComponent(address)}`);
  if (!r.ok && r.status !== 400) throw new Error("Friendbot could not fund this account");
}

export async function connectFreighter(): Promise<Wallet> {
  const conn = await freighter.isConnected();
  if (!conn.isConnected) throw new Error("Varial (formerly Freighter) isn't installed in this browser");
  const access = await freighter.requestAccess();
  if (access.error) throw new Error(String(access.error.message ?? access.error));
  const net = await freighter.getNetworkDetails();
  if (net.networkPassphrase && net.networkPassphrase !== NETWORK_PASSPHRASE) {
    throw new Error("Switch Varial to Testnet, then connect again");
  }
  const address = access.address;
  return {
    kind: "freighter",
    address,
    sign: async (xdr) => {
      const res = await freighter.signTransaction(xdr, { networkPassphrase: NETWORK_PASSPHRASE, address });
      if (res.error) throw new Error(String(res.error.message ?? res.error));
      return res.signedTxXdr;
    },
  };
}

// ---------------------------------------------------------------- clients

function opts(wallet?: Wallet | null) {
  return {
    networkPassphrase: NETWORK_PASSPHRASE,
    rpcUrl: RPC_URL,
    publicKey: wallet?.address,
    signTransaction: wallet
      ? async (xdr: string) => ({ signedTxXdr: await wallet.sign(xdr), signerAddress: wallet.address })
      : undefined,
  };
}

export const ajo = (wallet?: Wallet | null) => new AjoClient({ contractId: AJO_ID, ...opts(wallet) });
export const usdc = (wallet?: Wallet | null) => new UsdcClient({ contractId: USDC_ID, ...opts(wallet) });

export interface TxResult<T> {
  value: T;
  hash?: string;
}

type Sendable<T> = {
  signAndSend: () => Promise<{ result: T; sendTransactionResponse?: { hash: string } }>;
};

async function send<T>(tx: Sendable<T>): Promise<TxResult<T>> {
  const sent = await tx.signAndSend();
  return { value: sent.result, hash: sent.sendTransactionResponse?.hash };
}

// ---------------------------------------------------------------- reads

export async function listCircles(): Promise<Circle[]> {
  const client = ajo();
  const count = (await client.count()).result;
  const ids = Array.from({ length: count }, (_, i) => count - 1 - i);
  const circles = await Promise.all(
    ids.map(async (id) => {
      try {
        return (await client.circle({ id })).result;
      } catch {
        return null;
      }
    }),
  );
  return circles.filter((c): c is Circle => c !== null);
}

export async function getCircle(id: number): Promise<Circle> {
  return (await ajo().circle({ id })).result;
}

export async function getReputation(who: string): Promise<Reputation> {
  return (await ajo().reputation({ who })).result;
}

export async function usdcBalance(who: string): Promise<bigint> {
  return BigInt((await usdc().balance({ account: who })).result);
}

export async function allowance(who: string): Promise<bigint> {
  return BigInt((await usdc().allowance({ owner: who, spender: AJO_ID })).result);
}

export async function xlmFunded(who: string): Promise<boolean> {
  try {
    await server.getAccount(who);
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------- writes

export async function faucet(wallet: Wallet, usdcAmount = 1000) {
  return send(await usdc(wallet).faucet({ to: wallet.address, amount: toUnits(usdcAmount) }));
}

/**
 * Raise the Ajo contract's auto-debit allowance by `extra`, valid for ~60 days.
 * The allowance is shared by all of this wallet's circles, so it is topped up,
 * never overwritten.
 */
export async function approveAutoDebit(wallet: Wallet, extra: bigint) {
  const [latest, current] = await Promise.all([server.getLatestLedger(), allowance(wallet.address)]);
  const live = latest.sequence + 60 * 17_280; // ~5s ledgers
  return send(
    await usdc(wallet).approve({
      owner: wallet.address,
      spender: AJO_ID,
      amount: current + extra,
      live_until_ledger: live,
    }),
  );
}

export async function createCircle(
  wallet: Wallet,
  p: { name: string; contribution: number; collateral: number; size: number; periodSecs: number },
) {
  return send(
    await ajo(wallet).create({
      creator: wallet.address,
      name: p.name,
      token: USDC_ID,
      contribution: toUnits(p.contribution),
      collateral: toUnits(p.collateral),
      size: p.size,
      period: BigInt(p.periodSecs),
    }),
  );
}

export async function joinCircle(wallet: Wallet, id: number) {
  return send(await ajo(wallet).join({ id, member: wallet.address }));
}

export async function leaveCircle(wallet: Wallet, id: number) {
  return send(await ajo(wallet).leave({ id, member: wallet.address }));
}

export async function contribute(wallet: Wallet, id: number) {
  return send(await ajo(wallet).contribute({ id, member: wallet.address }));
}

export async function settle(wallet: Wallet, id: number) {
  return send(await ajo(wallet).settle({ id }));
}

export type { Circle, Reputation };
export { Status } from "@/contracts/ajo";

export const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;

/**
 * Soroban maps come back from the SDK as `[key, value][]` arrays even though the
 * generated types say `Map`. This reads either shape.
 */
export function mget<V>(m: unknown, key: string): V | undefined {
  if (m instanceof Map) return m.get(key) as V | undefined;
  if (Array.isArray(m)) return (m as [string, V][]).find(([k]) => k === key)?.[1];
  return undefined;
}
