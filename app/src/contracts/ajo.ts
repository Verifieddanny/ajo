import { Buffer } from "buffer";
import { Address } from "@stellar/stellar-sdk";
import {
  AssembledTransaction,
  Client as ContractClient,
  ClientOptions as ContractClientOptions,
  MethodOptions,
  Result,
  Spec as ContractSpec,
} from "@stellar/stellar-sdk/contract";
import type {
  u32,
  i32,
  u64,
  i64,
  u128,
  i128,
  u256,
  i256,
  Option,
  Timepoint,
  Duration,
} from "@stellar/stellar-sdk/contract";

if (typeof window !== "undefined") {
  //@ts-ignore Buffer exists
  window.Buffer = window.Buffer || Buffer;
}


export const networks = {
  testnet: {
    networkPassphrase: "Test SDF Network ; September 2015",
    contractId: "CDO2FOVNWPZ7ZMYRZBGOXVHMF4QPHO3X3RC2WGIZ2QR3O6XIUF75WOHM",
  }
} as const

export const Errors = {
  1: {message:"NotFound"},
  2: {message:"InvalidParams"},
  3: {message:"NotOpen"},
  4: {message:"NotActive"},
  5: {message:"AlreadyMember"},
  6: {message:"NotMember"},
  7: {message:"Full"},
  8: {message:"AlreadyPaid"},
  9: {message:"NotDue"}
}


export interface Circle {
  collateral: i128;
  contribution: i128;
  creator: string;
  /**
 * Timestamp after which the current round can be settled.
 */
due: u64;
  id: u32;
  /**
 * Collateral each member still has locked.
 */
locked: Map<string, i128>;
  /**
 * Join order while open; payout order once active.
 */
members: Array<string>;
  /**
 * Rounds each member missed in this circle.
 */
missed: Map<string, u32>;
  name: string;
  /**
 * Members who have paid in the current round.
 */
paid: Map<string, boolean>;
  /**
 * Total paid out so far.
 */
paid_out: i128;
  period: u64;
  /**
 * Zero-based index of the current round.
 */
round: u32;
  size: u32;
  status: Status;
  token: string;
}

export enum Status {
  Open = 0,
  Active = 1,
  Done = 2,
}







export interface Reputation {
  /**
 * Circles finished with no missed payment.
 */
completed: u32;
  /**
 * Total contributed across all circles.
 */
contributed: i128;
  /**
 * Payments the contract had to cover from collateral.
 */
missed: u32;
}


export interface Client {
  /**
   * Construct and simulate a join transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Join an open circle by locking the collateral. The circle starts when it fills.
   */
  join: ({id, member}: {id: u32, member: string}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a count transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  count: (options?: MethodOptions) => Promise<AssembledTransaction<u32>>

  /**
   * Construct and simulate a leave transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Leave a circle that hasn't started yet and get the collateral back.
   */
  leave: ({id, member}: {id: u32, member: string}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a circle transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  circle: ({id}: {id: u32}, options?: MethodOptions) => Promise<AssembledTransaction<Circle>>

  /**
   * Construct and simulate a create transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Create a circle. The creator joins it as the first member.
   */
  create: ({creator, name, token, contribution, collateral, size, period}: {creator: string, name: string, token: string, contribution: i128, collateral: i128, size: u32, period: u64}, options?: MethodOptions) => Promise<AssembledTransaction<u32>>

  /**
   * Construct and simulate a settle transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Close the current round once it's due. Anyone can call it.
   * 
   * For each member who hasn't paid: pull the contribution through their
   * allowance; if that fails, take it from their collateral; if that is
   * short too, the pot is smaller. Then pay the pot to this round's member.
   */
  settle: ({id}: {id: u32}, options?: MethodOptions) => Promise<AssembledTransaction<i128>>

  /**
   * Construct and simulate a contribute transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Pay this round's contribution now, without waiting for the auto-debit.
   */
  contribute: ({id, member}: {id: u32, member: string}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a reputation transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  reputation: ({who}: {who: string}, options?: MethodOptions) => Promise<AssembledTransaction<Reputation>>

}
export class Client extends ContractClient {
  static async deploy<T = Client>(
    /** Options for initializing a Client as well as for calling a method, with extras specific to deploying. */
    options: MethodOptions &
      Omit<ContractClientOptions, "contractId"> & {
        /** The hash of the Wasm blob, which must already be installed on-chain. */
        wasmHash: Buffer | string;
        /** Salt used to generate the contract's ID. Passed through to {@link Operation.createCustomContract}. Default: random. */
        salt?: Buffer | Uint8Array;
        /** The format used to decode `wasmHash`, if it's provided as a string. */
        format?: "hex" | "base64";
      }
  ): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(null, options)
  }
  constructor(public readonly options: ContractClientOptions) {
    super(
      new ContractSpec([ "AAAABAAAAAAAAAAAAAAABUVycm9yAAAAAAAACQAAAAAAAAAITm90Rm91bmQAAAABAAAAAAAAAA1JbnZhbGlkUGFyYW1zAAAAAAAAAgAAAAAAAAAHTm90T3BlbgAAAAADAAAAAAAAAAlOb3RBY3RpdmUAAAAAAAAEAAAAAAAAAA1BbHJlYWR5TWVtYmVyAAAAAAAABQAAAAAAAAAJTm90TWVtYmVyAAAAAAAABgAAAAAAAAAERnVsbAAAAAcAAAAAAAAAC0FscmVhZHlQYWlkAAAAAAgAAAAAAAAABk5vdER1ZQAAAAAACQ==",
        "AAAAAQAAAAAAAAAAAAAABkNpcmNsZQAAAAAAEAAAAAAAAAAKY29sbGF0ZXJhbAAAAAAACwAAAAAAAAAMY29udHJpYnV0aW9uAAAACwAAAAAAAAAHY3JlYXRvcgAAAAATAAAAN1RpbWVzdGFtcCBhZnRlciB3aGljaCB0aGUgY3VycmVudCByb3VuZCBjYW4gYmUgc2V0dGxlZC4AAAAAA2R1ZQAAAAAGAAAAAAAAAAJpZAAAAAAABAAAAChDb2xsYXRlcmFsIGVhY2ggbWVtYmVyIHN0aWxsIGhhcyBsb2NrZWQuAAAABmxvY2tlZAAAAAAD7AAAABMAAAALAAAAMEpvaW4gb3JkZXIgd2hpbGUgb3BlbjsgcGF5b3V0IG9yZGVyIG9uY2UgYWN0aXZlLgAAAAdtZW1iZXJzAAAAA+oAAAATAAAAKVJvdW5kcyBlYWNoIG1lbWJlciBtaXNzZWQgaW4gdGhpcyBjaXJjbGUuAAAAAAAABm1pc3NlZAAAAAAD7AAAABMAAAAEAAAAAAAAAARuYW1lAAAAEAAAACtNZW1iZXJzIHdobyBoYXZlIHBhaWQgaW4gdGhlIGN1cnJlbnQgcm91bmQuAAAAAARwYWlkAAAD7AAAABMAAAABAAAAFlRvdGFsIHBhaWQgb3V0IHNvIGZhci4AAAAAAAhwYWlkX291dAAAAAsAAAAAAAAABnBlcmlvZAAAAAAABgAAACZaZXJvLWJhc2VkIGluZGV4IG9mIHRoZSBjdXJyZW50IHJvdW5kLgAAAAAABXJvdW5kAAAAAAAABAAAAAAAAAAEc2l6ZQAAAAQAAAAAAAAABnN0YXR1cwAAAAAH0AAAAAZTdGF0dXMAAAAAAAAAAAAFdG9rZW4AAAAAAAAT",
        "AAAAAwAAAAAAAAAAAAAABlN0YXR1cwAAAAAAAwAAAAAAAAAET3BlbgAAAAAAAAAAAAAABkFjdGl2ZQAAAAAAAQAAAAAAAAAERG9uZQAAAAI=",
        "AAAABQAAAAAAAAAAAAAABkpvaW5lZAAAAAAAAQAAAAZqb2luZWQAAAAAAAIAAAAAAAAABmNpcmNsZQAAAAAABAAAAAEAAAAAAAAABm1lbWJlcgAAAAAAEwAAAAAAAAAC",
        "AAAABQAAAAAAAAAAAAAAB0NyZWF0ZWQAAAAAAQAAAAdjcmVhdGVkAAAAAAQAAAAAAAAABmNpcmNsZQAAAAAABAAAAAEAAAAAAAAAB2NyZWF0b3IAAAAAEwAAAAAAAAAAAAAABHNpemUAAAAEAAAAAAAAAAAAAAAMY29udHJpYnV0aW9uAAAACwAAAAAAAAAC",
        "AAAABQAAAAAAAAAAAAAAB1BhaWRPdXQAAAAAAQAAAAhwYWlkX291dAAAAAQAAAAAAAAABmNpcmNsZQAAAAAABAAAAAEAAAAAAAAABXJvdW5kAAAAAAAABAAAAAEAAAAAAAAAAnRvAAAAAAATAAAAAAAAAAAAAAAGYW1vdW50AAAAAAALAAAAAAAAAAI=",
        "AAAABQAAAAAAAAAAAAAAB1N0YXJ0ZWQAAAAAAQAAAAdzdGFydGVkAAAAAAMAAAAAAAAABmNpcmNsZQAAAAAABAAAAAEAAAAAAAAABW9yZGVyAAAAAAAD6gAAABMAAAAAAAAAAAAAAANkdWUAAAAABgAAAAAAAAAC",
        "AAAABQAAAAAAAAAAAAAACEZpbmlzaGVkAAAAAQAAAAhmaW5pc2hlZAAAAAEAAAAAAAAABmNpcmNsZQAAAAAABAAAAAEAAAAC",
        "AAAAAQAAAAAAAAAAAAAAClJlcHV0YXRpb24AAAAAAAMAAAAoQ2lyY2xlcyBmaW5pc2hlZCB3aXRoIG5vIG1pc3NlZCBwYXltZW50LgAAAAljb21wbGV0ZWQAAAAAAAAEAAAAJVRvdGFsIGNvbnRyaWJ1dGVkIGFjcm9zcyBhbGwgY2lyY2xlcy4AAAAAAAALY29udHJpYnV0ZWQAAAAACwAAADNQYXltZW50cyB0aGUgY29udHJhY3QgaGFkIHRvIGNvdmVyIGZyb20gY29sbGF0ZXJhbC4AAAAABm1pc3NlZAAAAAAABA==",
        "AAAABQAAAFlgaG93YDogMCA9IHBhaWQgYnkgdGhlIG1lbWJlciwgMSA9IGF1dG8tZGViaXRlZCwgMiA9IGNvdmVyZWQgZnJvbSBjb2xsYXRlcmFsLCAzID0gdW5wYWlkLgAAAAAAAAAAAAALQ29udHJpYnV0ZWQAAAAAAQAAAAtjb250cmlidXRlZAAAAAAFAAAAAAAAAAZjaXJjbGUAAAAAAAQAAAABAAAAAAAAAAVyb3VuZAAAAAAAAAQAAAABAAAAAAAAAAZtZW1iZXIAAAAAABMAAAAAAAAAAAAAAAZhbW91bnQAAAAAAAsAAAAAAAAAAAAAAANob3cAAAAABAAAAAAAAAAC",
        "AAAAAAAAAE9Kb2luIGFuIG9wZW4gY2lyY2xlIGJ5IGxvY2tpbmcgdGhlIGNvbGxhdGVyYWwuIFRoZSBjaXJjbGUgc3RhcnRzIHdoZW4gaXQgZmlsbHMuAAAAAARqb2luAAAAAgAAAAAAAAACaWQAAAAAAAQAAAAAAAAABm1lbWJlcgAAAAAAEwAAAAA=",
        "AAAAAAAAAAAAAAAFY291bnQAAAAAAAAAAAAAAQAAAAQ=",
        "AAAAAAAAAENMZWF2ZSBhIGNpcmNsZSB0aGF0IGhhc24ndCBzdGFydGVkIHlldCBhbmQgZ2V0IHRoZSBjb2xsYXRlcmFsIGJhY2suAAAAAAVsZWF2ZQAAAAAAAAIAAAAAAAAAAmlkAAAAAAAEAAAAAAAAAAZtZW1iZXIAAAAAABMAAAAA",
        "AAAAAAAAAAAAAAAGY2lyY2xlAAAAAAABAAAAAAAAAAJpZAAAAAAABAAAAAEAAAfQAAAABkNpcmNsZQAA",
        "AAAAAAAAADpDcmVhdGUgYSBjaXJjbGUuIFRoZSBjcmVhdG9yIGpvaW5zIGl0IGFzIHRoZSBmaXJzdCBtZW1iZXIuAAAAAAAGY3JlYXRlAAAAAAAHAAAAAAAAAAdjcmVhdG9yAAAAABMAAAAAAAAABG5hbWUAAAAQAAAAAAAAAAV0b2tlbgAAAAAAABMAAAAAAAAADGNvbnRyaWJ1dGlvbgAAAAsAAAAAAAAACmNvbGxhdGVyYWwAAAAAAAsAAAAAAAAABHNpemUAAAAEAAAAAAAAAAZwZXJpb2QAAAAAAAYAAAABAAAABA==",
        "AAAAAAAAAQxDbG9zZSB0aGUgY3VycmVudCByb3VuZCBvbmNlIGl0J3MgZHVlLiBBbnlvbmUgY2FuIGNhbGwgaXQuCgpGb3IgZWFjaCBtZW1iZXIgd2hvIGhhc24ndCBwYWlkOiBwdWxsIHRoZSBjb250cmlidXRpb24gdGhyb3VnaCB0aGVpcgphbGxvd2FuY2U7IGlmIHRoYXQgZmFpbHMsIHRha2UgaXQgZnJvbSB0aGVpciBjb2xsYXRlcmFsOyBpZiB0aGF0IGlzCnNob3J0IHRvbywgdGhlIHBvdCBpcyBzbWFsbGVyLiBUaGVuIHBheSB0aGUgcG90IHRvIHRoaXMgcm91bmQncyBtZW1iZXIuAAAABnNldHRsZQAAAAAAAQAAAAAAAAACaWQAAAAAAAQAAAABAAAACw==",
        "AAAAAAAAAEZQYXkgdGhpcyByb3VuZCdzIGNvbnRyaWJ1dGlvbiBub3csIHdpdGhvdXQgd2FpdGluZyBmb3IgdGhlIGF1dG8tZGViaXQuAAAAAAAKY29udHJpYnV0ZQAAAAAAAgAAAAAAAAACaWQAAAAAAAQAAAAAAAAABm1lbWJlcgAAAAAAEwAAAAA=",
        "AAAAAAAAAAAAAAAKcmVwdXRhdGlvbgAAAAAAAQAAAAAAAAADd2hvAAAAABMAAAABAAAH0AAAAApSZXB1dGF0aW9uAAA=" ]),
      options
    )
  }
  public readonly fromJSON = {
    join: this.txFromJSON<null>,
        count: this.txFromJSON<u32>,
        leave: this.txFromJSON<null>,
        circle: this.txFromJSON<Circle>,
        create: this.txFromJSON<u32>,
        settle: this.txFromJSON<i128>,
        contribute: this.txFromJSON<null>,
        reputation: this.txFromJSON<Reputation>
  }
}