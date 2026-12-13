import { NextRequest, NextResponse } from "next/server";
import { checkIn, readState } from "@/lib/store";

export async function GET(req: NextRequest) {
  const uid = new URL(req.url).searchParams.get("uid")?.toLowerCase();
  if (!uid) return NextResponse.json({ error: "uid required" }, { status: 400 });
  const state = await readState();
  return NextResponse.json({ user: state.users[uid] || null });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  if (!body.uid) return NextResponse.json({ error: "uid required" }, { status: 400 });
  const user = await checkIn(String(body.uid).toLowerCase(), body.username || "member");
  return NextResponse.json({ user });
}
