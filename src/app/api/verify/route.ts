import { NextRequest, NextResponse } from "next/server";
import { getChain } from "@/lib/chains";
import { isTxHash, verifyUsdcTransfer } from "@/lib/evm";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = new URL(req.url).searchParams;
  const tx = sp.get("tx") || "";
  if (!isTxHash(tx)) return NextResponse.json({ error: "Valid 0x transaction hash required" }, { status: 400 });
  const chain = getChain(sp.get("chain"));
  try {
    const v = await verifyUsdcTransfer(chain, tx, {
      from: sp.get("from") || undefined, to: sp.get("to") || undefined,
      minAmount: sp.get("min") ? Number(sp.get("min")) : undefined,
    });
    return NextResponse.json(v);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "RPC error" }, { status: 502 });
  }
}
