import { escrowAddress, getChain, type ChainKey } from "./chains";
import { demoTxHash, verifyUsdcTransfer, type TxVerification } from "./evm";

/**
 * On-chain mode is active for a chain once a KazoraEscrow address is configured
 * for it and KAZORA_FORCE_DEMO is not "true". Otherwise Judge Demo Mode runs the
 * identical flow with clearly labeled simulated hashes.
 */
export function isDemoMode(chain: ChainKey): boolean {
  if (process.env.KAZORA_FORCE_DEMO === "true") return true;
  return !escrowAddress(chain);
}

export interface SettlementResult {
  ok: boolean;
  mode: "demo" | "onchain";
  txHash: string;
  verification?: TxVerification;
  error?: string;
}

/** Funding: the poster's USDC must have moved into the escrow contract. */
export async function settleFunding(opts: {
  chain: ChainKey; gigId: string; from: string; amount: number; txHash?: string;
}): Promise<SettlementResult> {
  if (isDemoMode(opts.chain)) return { ok: true, mode: "demo", txHash: demoTxHash("fund" + opts.gigId) };
  if (!opts.txHash) return { ok: false, mode: "onchain", txHash: "", error: "txHash required in on-chain mode" };
  const chain = getChain(opts.chain);
  const verification = await verifyUsdcTransfer(chain, opts.txHash, {
    from: opts.from, to: escrowAddress(opts.chain), minAmount: opts.amount,
  });
  return { ok: verification.ok, mode: "onchain", txHash: opts.txHash, verification, error: verification.reason };
}

/** Payout: USDC must have moved from the escrow contract to the solver. */
export async function settlePayout(opts: {
  chain: ChainKey; gigId: string; solver: string; amount: number; txHash?: string;
}): Promise<SettlementResult> {
  if (isDemoMode(opts.chain)) return { ok: true, mode: "demo", txHash: demoTxHash("payout" + opts.gigId) };
  if (!opts.txHash) return { ok: false, mode: "onchain", txHash: "", error: "txHash required in on-chain mode" };
  const chain = getChain(opts.chain);
  const verification = await verifyUsdcTransfer(chain, opts.txHash, {
    from: escrowAddress(opts.chain), to: opts.solver, minAmount: opts.amount,
  });
  return { ok: verification.ok, mode: "onchain", txHash: opts.txHash, verification, error: verification.reason };
}
