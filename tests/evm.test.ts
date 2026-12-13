import { describe, expect, it, vi } from "vitest";
import { CHAINS, SAMPLE_TX } from "@/lib/chains";
import { encodeApprove, encodeFund, encodeRelease, gigIdToBytes32, toUnits, fromUnits, verifyUsdcTransfer, TRANSFER_TOPIC } from "@/lib/evm";
import { settleFunding, isDemoMode } from "@/lib/settlement";

const arb = CHAINS["arbitrum-sepolia"];
const pad = (a: string) => "0x" + a.slice(2).padStart(64, "0");

function mockReceipt(receipt: unknown) {
  return vi.fn(async () => new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: receipt }), { status: 200 })) as unknown as typeof fetch;
}

const okReceipt = {
  status: "0x1", blockNumber: "0x10",
  logs: [{ address: arb.usdc.toLowerCase(), topics: [TRANSFER_TOPIC, pad(SAMPLE_TX.from), pad(SAMPLE_TX.to)], data: "0x" + (1_000_000).toString(16).padStart(64, "0"), logIndex: "0x0" }],
};

describe("USDC units and ABI encoding", () => {
  it("converts 6-decimal units", () => {
    expect(toUnits(12.5)).toBe(12_500_000n);
    expect(fromUnits(1_000_000n)).toBe(1);
  });
  it("encodes approve / fund / release calldata", () => {
    const spender = "0x" + "ab".repeat(20);
    const a = encodeApprove(spender, 5_000_000n);
    expect(a.startsWith("0x095ea7b3")).toBe(true);
    expect(a.length).toBe(10 + 128);
    const f = encodeFund("gig-1", 5_000_000n, 1_900_000_000);
    expect(f.startsWith("0x3dc01961")).toBe(true);
    expect(f.length).toBe(10 + 192);
    expect(encodeRelease("gig-1", spender).length).toBe(10 + 128);
    expect(gigIdToBytes32("gig-1")).toMatch(/^0x6769672d310+$/);
  });
});

describe("on-chain verification", () => {
  it("accepts a matching successful USDC transfer", async () => {
    const v = await verifyUsdcTransfer(arb, SAMPLE_TX.hash, { from: SAMPLE_TX.from, to: SAMPLE_TX.to, minAmount: 1 }, mockReceipt(okReceipt));
    expect(v.ok).toBe(true);
    expect(v.matched?.amount).toBe(1);
  });
  it("rejects underpayment, wrong recipient, reverts and missing txs", async () => {
    expect((await verifyUsdcTransfer(arb, SAMPLE_TX.hash, { minAmount: 2 }, mockReceipt(okReceipt))).ok).toBe(false);
    expect((await verifyUsdcTransfer(arb, SAMPLE_TX.hash, { to: "0x" + "9".repeat(40) }, mockReceipt(okReceipt))).ok).toBe(false);
    expect((await verifyUsdcTransfer(arb, SAMPLE_TX.hash, {}, mockReceipt({ ...okReceipt, status: "0x0" }))).status).toBe("reverted");
    expect((await verifyUsdcTransfer(arb, SAMPLE_TX.hash, {}, mockReceipt(null))).status).toBe("not-found");
    expect((await verifyUsdcTransfer(arb, "0x123", {})).ok).toBe(false);
  });
  it("ignores transfers of other tokens", async () => {
    const other = { ...okReceipt, logs: [{ ...okReceipt.logs[0], address: "0x" + "1".repeat(40) }] };
    expect((await verifyUsdcTransfer(arb, SAMPLE_TX.hash, {}, mockReceipt(other))).transfers).toHaveLength(0);
  });
});

describe("settlement mode", () => {
  it("is demo without an escrow address and requires a tx hash when on-chain", async () => {
    delete process.env.NEXT_PUBLIC_KAZORA_ESCROW_ARBITRUM_SEPOLIA;
    expect(isDemoMode("arbitrum-sepolia")).toBe(true);
    process.env.NEXT_PUBLIC_KAZORA_ESCROW_ARBITRUM_SEPOLIA = "0x" + "e".repeat(40);
    expect(isDemoMode("arbitrum-sepolia")).toBe(false);
    const r = await settleFunding({ chain: "arbitrum-sepolia", gigId: "g", from: SAMPLE_TX.from, amount: 1 });
    expect(r.ok).toBe(false);
    delete process.env.NEXT_PUBLIC_KAZORA_ESCROW_ARBITRUM_SEPOLIA;
  });
});

describe.runIf(process.env.KAZORA_LIVE_RPC === "1")("live Arbitrum Sepolia RPC", () => {
  it("verifies a real USDC transfer", async () => {
    const v = await verifyUsdcTransfer(arb, SAMPLE_TX.hash, { from: SAMPLE_TX.from, to: SAMPLE_TX.to, minAmount: 1 });
    expect(v.ok).toBe(true);
  }, 20000);
});
