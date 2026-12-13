import { NextRequest, NextResponse } from "next/server";
import { isChainKey, defaultChainKey } from "@/lib/chains";
import { settlePayout } from "@/lib/settlement";
import { getGig, recordPayment, releasePayout } from "@/lib/store";

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = await req.json();
  const posterUid = String(body.posterUid || "").toLowerCase();
  const gig = await getGig(id);
  if (!gig) return NextResponse.json({ error: "Gig not found" }, { status: 404 });
  if (gig.status !== "submitted") return NextResponse.json({ error: "Gig proof not submitted" }, { status: 400 });
  if (gig.posterUid !== posterUid) return NextResponse.json({ error: "Only the poster can release payout" }, { status: 403 });
  const chain = isChainKey(gig.chain) ? gig.chain : defaultChainKey();
  try {
    const result = await settlePayout({ chain, gigId: gig.id, solver: gig.solverUid || "", amount: gig.rewardUsdc, txHash: body.txHash });
    if (!result.ok) {
      return NextResponse.json({ error: result.error || "Payout not verified", verification: result.verification }, { status: 422 });
    }
    const done = await releasePayout(gig.id, posterUid, result.txHash);
    await recordPayment({
      paymentId: `payout-${gig.id}`, gigId: gig.id, amount: gig.rewardUsdc, memo: `Payout: ${gig.title}`,
      direction: "payout", status: "completed", txHash: result.txHash, chain, mode: result.mode,
      completedAt: new Date().toISOString(),
    });
    return NextResponse.json({ gig: done, mode: result.mode, txHash: result.txHash, verification: result.verification });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Release failed" }, { status: 400 });
  }
}
