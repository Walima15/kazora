import { NextRequest, NextResponse } from "next/server";
import { getChain } from "@/lib/chains";
import { isAddress, readUsdcBalance } from "@/lib/evm";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = new URL(req.url).searchParams;
  const address = sp.get("address");
  if (!isAddress(address)) return NextResponse.json({ error: "address required" }, { status: 400 });
  const chain = getChain(sp.get("chain"));
  try {
    return NextResponse.json({ chain: chain.key, address, usdc: await readUsdcBalance(chain, address) });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "RPC error" }, { status: 502 });
  }
}
