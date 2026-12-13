import { NextRequest, NextResponse } from "next/server";
import { createGig, listGigs } from "@/lib/store";
import type { GigCategory } from "@/lib/types";
import { CATEGORIES } from "@/lib/types";
import { defaultChainKey, isChainKey } from "@/lib/chains";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = (searchParams.get("category") || "All") as GigCategory | "All";
  const q = searchParams.get("q") || undefined;
  const status = searchParams.get("status") || undefined;
  const gigs = await listGigs({ category, q, status });
  return NextResponse.json({ gigs });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { title, description, category, rewardUsdc, turnaroundHours, checklist, posterUid, posterUsername, location, chain } = body;

  if (!title || !description || !category || !rewardUsdc || !posterUid) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }
  if (!CATEGORIES.includes(category)) {
    return NextResponse.json({ error: "Invalid category" }, { status: 400 });
  }
  if (typeof rewardUsdc !== "number" || rewardUsdc <= 0 || rewardUsdc > 10000) {
    return NextResponse.json({ error: "rewardUsdc must be between 0 and 10,000" }, { status: 400 });
  }

  const gig = await createGig({
    title,
    description,
    category,
    rewardUsdc: Math.round(rewardUsdc * 100) / 100,
    turnaroundHours: turnaroundHours || 24,
    checklist: Array.isArray(checklist) && checklist.length ? checklist : [{ label: "Proof of completion", required: true }],
    posterUid: String(posterUid).toLowerCase(),
    posterUsername: posterUsername || "poster",
    location: typeof location === "string" && location.trim() ? location.trim().slice(0, 60) : "Remote",
    chain: isChainKey(chain) ? chain : defaultChainKey(),
  });

  return NextResponse.json({ gig }, { status: 201 });
}
