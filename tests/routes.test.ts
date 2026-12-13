import { beforeEach, describe, expect, it } from "vitest";
import { POST as createGig, GET as listGigs } from "@/app/api/gigs/route";
import { POST as fund } from "@/app/api/escrow/fund/route";
import { POST as claim } from "@/app/api/gigs/[id]/claim/route";
import { POST as proof } from "@/app/api/gigs/[id]/proof/route";
import { POST as release } from "@/app/api/gigs/[id]/release/route";
import { POST as streak } from "@/app/api/streak/route";
import { GET as me } from "@/app/api/me/route";
import { resetState } from "@/lib/store";
import { NextRequest } from "next/server";

const POSTER = "0x1111111111111111111111111111111111111111";
const SOLVER = "0x2222222222222222222222222222222222222222";
const jsonReq = (url: string, body: unknown) =>
  new NextRequest(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

beforeEach(async () => {
  process.env.KAZORA_DATA_DIR = `/tmp/kazora-route-${process.pid}`;
  delete process.env.NEXT_PUBLIC_KAZORA_ESCROW_ARBITRUM_SEPOLIA;
  delete process.env.NEXT_PUBLIC_KAZORA_ESCROW_BASE_SEPOLIA;
  await resetState();
});

describe("API routes (Judge Demo Mode)", () => {
  it("runs the full USDC escrow lifecycle", async () => {
    const created = await createGig(jsonReq("http://localhost/api/gigs", {
      title: "API gig", description: "desc", category: "Translation", rewardUsdc: 12.5, turnaroundHours: 6,
      checklist: [{ label: "Text", required: true }], posterUid: POSTER, posterUsername: "poster", chain: "base-sepolia",
    }));
    expect(created.status).toBe(201);
    const { gig } = await created.json();
    expect(gig.chain).toBe("base-sepolia");
    expect(gig.status).toBe("open");

    const intruder = await fund(jsonReq("http://localhost/api/escrow/fund", { gigId: gig.id, from: SOLVER }));
    expect(intruder.status).toBe(403);

    const funded = await fund(jsonReq("http://localhost/api/escrow/fund", { gigId: gig.id, from: POSTER }));
    const f = await funded.json();
    expect(funded.status).toBe(200);
    expect(f.mode).toBe("demo");
    expect(f.gig.status).toBe("funded");
    expect(f.txHash).toMatch(/^0xde[0-9a-f]{62}$/);

    const c = await claim(jsonReq("http://x", { solverUid: SOLVER, solverUsername: "solver" }), ctx(gig.id));
    expect((await c.json()).gig.status).toBe("claimed");
    const p = await proof(jsonReq("http://x", { solverUid: SOLVER, proofUrl: "https://example.com", proofNote: "done" }), ctx(gig.id));
    expect((await p.json()).gig.status).toBe("submitted");

    const wrong = await release(jsonReq("http://x", { posterUid: SOLVER }), ctx(gig.id));
    expect(wrong.status).toBe(403);
    const r = await release(jsonReq("http://x", { posterUid: POSTER }), ctx(gig.id));
    const rd = await r.json();
    expect(rd.gig.status).toBe("completed");
    expect(rd.gig.payoutTxHash).toBeTruthy();
  });

  it("validates reward and lists gigs", async () => {
    const bad = await createGig(jsonReq("http://localhost/api/gigs", { title: "t", description: "d", category: "Design", rewardUsdc: -1, posterUid: POSTER }));
    expect(bad.status).toBe(400);
    const list = await listGigs(new NextRequest("http://localhost/api/gigs?category=Design"));
    const { gigs } = await list.json();
    expect(gigs.length).toBeGreaterThan(0);
    expect(gigs.every((g: { category: string }) => g.category === "Design")).toBe(true);
  });

  it("checks in streaks and reports network config", async () => {
    const s = await streak(jsonReq("http://x", { uid: SOLVER, username: "solver" }));
    expect((await s.json()).user.streakDays).toBe(1);
    const cfg = await (await me()).json();
    expect(cfg.defaultChain).toBe("arbitrum-sepolia");
    expect(cfg.demo).toBe(true);
    expect(cfg.chains.map((c: { chainId: number }) => c.chainId)).toEqual([421614, 84532]);
  });
});
