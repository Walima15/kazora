import { NextRequest, NextResponse } from "next/server";
import { CHAINS, defaultChainKey, escrowAddress } from "@/lib/chains";
import { isDemoMode } from "@/lib/settlement";
import { upsertUser, readState } from "@/lib/store";

export async function GET() {
  const key = defaultChainKey();
  return NextResponse.json({
    defaultChain: key,
    demo: isDemoMode(key),
    chains: Object.values(CHAINS).map((c) => ({
      ...c,
      escrow: escrowAddress(c.key) || null,
      demo: isDemoMode(c.key),
    })),
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { uid, username } = body as { uid?: string; username?: string };
  if (!uid) return NextResponse.json({ error: "uid required" }, { status: 400 });
  const id = uid.toLowerCase();
  await upsertUser(id, username || `${id.slice(0, 6)}…${id.slice(-4)}`);
  const state = await readState();
  return NextResponse.json({ user: state.users[id] });
}
