import type { ChainConfig } from "./chains";

/** keccak256("Transfer(address,address,uint256)") */
export const TRANSFER_TOPIC =
  "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

/** Function selectors (verified against solc output in tests/contract.test.ts). */
export const SELECTORS = {
  approve: "0x095ea7b3",
  balanceOf: "0x70a08231",
  fund: "0x3dc01961",
  release: "0x1bbdcfd3",
  refund: "0x7249fbb6",
} as const;

export const USDC_DECIMALS = 6;

export function toUnits(usdc: number): bigint {
  return BigInt(Math.round(usdc * 10 ** USDC_DECIMALS));
}

export function fromUnits(units: bigint): number {
  return Number(units) / 10 ** USDC_DECIMALS;
}

export function isAddress(v: unknown): v is string {
  return typeof v === "string" && /^0x[0-9a-fA-F]{40}$/.test(v);
}

export function isTxHash(v: unknown): v is string {
  return typeof v === "string" && /^0x[0-9a-fA-F]{64}$/.test(v);
}

const pad = (hex: string) => hex.replace(/^0x/, "").toLowerCase().padStart(64, "0");

export function encodeAddress(a: string): string {
  return pad(a);
}

export function encodeUint(v: bigint): string {
  return pad(v.toString(16));
}

/** Deterministic bytes32 gig id derived from the app's gig id string. */
export function gigIdToBytes32(id: string): string {
  const bytes = new TextEncoder().encode(id);
  let hex = "";
  for (const b of bytes.slice(0, 32)) hex += b.toString(16).padStart(2, "0");
  return "0x" + hex.padEnd(64, "0");
}

export function encodeApprove(spender: string, amount: bigint): string {
  return SELECTORS.approve + encodeAddress(spender) + encodeUint(amount);
}

export function encodeFund(gigId: string, amount: bigint, deadline: number): string {
  return SELECTORS.fund + pad(gigIdToBytes32(gigId)) + encodeUint(amount) + encodeUint(BigInt(deadline));
}

export function encodeRelease(gigId: string, solver: string): string {
  return SELECTORS.release + pad(gigIdToBytes32(gigId)) + encodeAddress(solver);
}

export function encodeBalanceOf(owner: string): string {
  return SELECTORS.balanceOf + encodeAddress(owner);
}

export function topicToAddress(topic: string): string {
  return "0x" + topic.slice(-40).toLowerCase();
}

type FetchFn = typeof globalThis.fetch;

export async function rpc<T>(
  chain: ChainConfig,
  method: string,
  params: unknown[],
  fetchImpl: FetchFn = globalThis.fetch,
  timeoutMs = 6000,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(chain.rpcUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`RPC ${method} HTTP ${res.status}`);
    const json = (await res.json()) as { result?: T; error?: { message: string } };
    if (json.error) throw new Error(json.error.message);
    return json.result as T;
  } finally {
    clearTimeout(timer);
  }
}

export interface UsdcTransfer {
  from: string;
  to: string;
  amount: number;
  logIndex: number;
}

export interface TxVerification {
  ok: boolean;
  chain: string;
  chainId: number;
  txHash: string;
  status: "success" | "reverted" | "not-found";
  blockNumber?: number;
  transfers: UsdcTransfer[];
  matched?: UsdcTransfer;
  reason?: string;
}

interface Receipt {
  status: string;
  blockNumber: string;
  logs: { address: string; topics: string[]; data: string; logIndex: string }[];
}

export function parseUsdcTransfers(chain: ChainConfig, receipt: Receipt): UsdcTransfer[] {
  return receipt.logs
    .filter(
      (l) =>
        l.address.toLowerCase() === chain.usdc.toLowerCase() &&
        l.topics[0]?.toLowerCase() === TRANSFER_TOPIC &&
        l.topics.length === 3,
    )
    .map((l) => ({
      from: topicToAddress(l.topics[1]),
      to: topicToAddress(l.topics[2]),
      amount: fromUnits(BigInt(l.data)),
      logIndex: parseInt(l.logIndex, 16),
    }));
}

/**
 * Verifies a transaction on-chain via the public RPC: it must have succeeded and
 * contain a USDC Transfer matching from / to / minimum amount (when given).
 */
export async function verifyUsdcTransfer(
  chain: ChainConfig,
  txHash: string,
  expect: { from?: string; to?: string; minAmount?: number } = {},
  fetchImpl: FetchFn = globalThis.fetch,
): Promise<TxVerification> {
  const base = { chain: chain.name, chainId: chain.chainId, txHash, transfers: [] as UsdcTransfer[] };
  if (!isTxHash(txHash)) return { ...base, ok: false, status: "not-found", reason: "Invalid transaction hash" };
  const receipt = await rpc<Receipt | null>(chain, "eth_getTransactionReceipt", [txHash], fetchImpl);
  if (!receipt) return { ...base, ok: false, status: "not-found", reason: "Transaction not found on " + chain.name };
  const blockNumber = parseInt(receipt.blockNumber, 16);
  if (receipt.status !== "0x1") {
    return { ...base, ok: false, status: "reverted", blockNumber, reason: "Transaction reverted" };
  }
  const transfers = parseUsdcTransfers(chain, receipt);
  const matched = transfers.find(
    (t) =>
      (!expect.from || t.from === expect.from.toLowerCase()) &&
      (!expect.to || t.to === expect.to.toLowerCase()) &&
      (expect.minAmount === undefined || t.amount + 1e-9 >= expect.minAmount),
  );
  return {
    ...base,
    ok: Boolean(matched),
    status: "success",
    blockNumber,
    transfers,
    matched,
    reason: matched ? undefined : transfers.length ? "No USDC transfer matched the expected parties/amount" : "No USDC transfer in this transaction",
  };
}

export async function readUsdcBalance(chain: ChainConfig, owner: string, fetchImpl?: FetchFn): Promise<number> {
  const hex = await rpc<string>(chain, "eth_call", [{ to: chain.usdc, data: encodeBalanceOf(owner) }, "latest"], fetchImpl);
  return fromUnits(BigInt(hex === "0x" ? "0x0" : hex));
}

/** Labeled, obviously-simulated hash for Judge Demo Mode (never shown as on-chain). */
export function demoTxHash(seed: string): string {
  let h = 0n;
  for (const ch of seed + Date.now().toString()) h = (h * 131n + BigInt(ch.charCodeAt(0))) % (1n << 248n);
  return "0xde" + h.toString(16).padStart(62, "0");
}
