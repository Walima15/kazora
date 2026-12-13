import { NextRequest, NextResponse } from "next/server";
import { isChainKey, defaultChainKey } from "@/lib/chains";
import { settleFunding } from "@/lib/settlement";
import { fundGig, getGig, recordPayment } from "@/lib/store";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { gigId, txHash, from } = body as { gigId?: string; txHash?: string; from?: string };
  if (!gigId) return NextResponse.json({ error: "gigId required" }, { status: 400 });
  const gig = await getGig(gigId);
  if (!gig) return NextResponse.json({ error: "Gig not found" }, { status: 404 });
  if (from && from.toLowerCase() !== gig.posterUid) {
    return NextResponse.json({ error: "Only the poster can fund this gig" }, { status: 403 });
  }
  const chain = isChainKey(gig.chain) ? gig.chain : defaultChainKey();
  try {
    const result = await settleFunding({ chain, gigId: gig.id, from: gig.posterUid, amount: gig.rewardUsdc, txHash });
    if (!result.ok) {
      return NextResponse.json({ error: result.error || "Funding not verified", verification: result.verification }, { status: 422 });
    }
    const funded = await fundGig(gig.id, result.txHash, result.mode);
    await recordPayment({
      paymentId: `fund-${gig.id}`, gigId: gig.id, amount: gig.rewardUsdc, memo: `Escrow: ${gig.title}`,
      direction: "fund", status: "completed", txHash: result.txHash, chain, mode: result.mode,
      completedAt: new Date().toISOString(),
    });
    return NextResponse.json({ ok: true, gig: funded, mode: result.mode, txHash: result.txHash, verification: result.verification });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Funding failed" }, { status: 400 });
  }
}
