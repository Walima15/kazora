import { NextResponse } from "next/server";
import { CHAINS, escrowAddress } from "@/lib/chains";
import { rpc } from "@/lib/evm";
import { isDemoMode } from "@/lib/settlement";

export const dynamic = "force-dynamic";

export async function GET() {
  const results = await Promise.all(
    Object.values(CHAINS).map(async (c) => {
      const started = Date.now();
      try {
        const [chainId, block, code] = await Promise.all([
          rpc<string>(c, "eth_chainId", []),
          rpc<string>(c, "eth_blockNumber", []),
          rpc<string>(c, "eth_getCode", [c.usdc, "latest"]),
        ]);
        return {
          key: c.key, name: c.name, ok: parseInt(chainId, 16) === c.chainId,
          chainId: parseInt(chainId, 16), blockNumber: parseInt(block, 16),
          usdc: c.usdc, usdcDeployed: code.length > 2, latencyMs: Date.now() - started,
          escrow: escrowAddress(c.key) || null, demo: isDemoMode(c.key), explorer: c.explorer,
        };
      } catch (e) {
        return { key: c.key, name: c.name, ok: false, error: e instanceof Error ? e.message : "RPC error", latencyMs: Date.now() - started, usdc: c.usdc, escrow: escrowAddress(c.key) || null, demo: isDemoMode(c.key), explorer: c.explorer };
      }
    }),
  );
  return NextResponse.json({ networks: results, checkedAt: new Date().toISOString() });
}
