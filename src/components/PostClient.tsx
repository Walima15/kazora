"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/AppHeader";
import { useWalletContext } from "@/components/Providers";
import { CHAINS } from "@/lib/chains";
import { CATEGORIES, type GigCategory } from "@/lib/types";

export function PostClient() {
  const { state, ensureUser, fundEscrow, busy } = useWalletContext();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<GigCategory>("Design");
  const [rewardUsdc, setRewardUsdc] = useState(15);
  const [turnaroundHours, setTurnaroundHours] = useState(24);
  const [location, setLocation] = useState("Lusaka · Remote OK");
  const [checklistText, setChecklistText] = useState("Deliverable uploaded\nMeets the brief");
  const [status, setStatus] = useState<string | null>(null);
  const chain = CHAINS[state.chain];
  const fee = 0;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    const user = await ensureUser("poster");
    const checklist = checklistText.split("\n").map((l) => l.trim()).filter(Boolean).map((label) => ({ label, required: true }));
    const res = await fetch("/api/gigs", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, description, category, rewardUsdc, turnaroundHours, checklist, location, chain: state.chain, posterUid: user.uid, posterUsername: user.username }),
    });
    const data = await res.json();
    if (!res.ok) { setStatus(data.error || "Could not create gig"); return; }
    setStatus("Gig created. Locking USDC in escrow…");
    try {
      await fundEscrow(data.gig);
      setStatus("Escrow funded. Opening your gig…");
      router.push(`/gigs/${data.gig.id}`);
    } catch {
      setStatus("Gig saved but not funded yet. You can fund it from the gig page.");
    }
  }

  return (
    <>
      <PageHeader eyebrow="New gig" title="Post a gig, fund it once." subtitle="Your USDC is locked in escrow up front, so solvers know the money is real. You release it only after the checklist is met." />
      <form onSubmit={onSubmit} className="kz-container grid lg:grid-cols-[1.6fr_1fr] gap-6 pb-20">
        <div className="kz-card p-7 space-y-5">
          <label className="kz-label">Title<input className="kz-input" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Design a WhatsApp status flyer" /></label>
          <label className="kz-label">Description<textarea className="kz-input min-h-28" required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What does done look like?" /></label>
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="kz-label">Category<select className="kz-input" value={category} onChange={(e) => setCategory(e.target.value as GigCategory)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className="kz-label">Location<input className="kz-input" value={location} onChange={(e) => setLocation(e.target.value)} /></label>
            <label className="kz-label">Reward (USDC)<input className="kz-input kz-mono" type="number" min={1} step={0.5} required value={rewardUsdc} onChange={(e) => setRewardUsdc(Number(e.target.value))} /></label>
            <label className="kz-label">Turnaround (hours)<input className="kz-input kz-mono" type="number" min={1} required value={turnaroundHours} onChange={(e) => setTurnaroundHours(Number(e.target.value))} /></label>
          </div>
          <label className="kz-label">Verification checklist (one per line)<textarea className="kz-input min-h-24" value={checklistText} onChange={(e) => setChecklistText(e.target.value)} /></label>
        </div>
        <aside className="space-y-4">
          <div className="kz-card kz-escrow p-7">
            <p className="kz-eyebrow kz-eyebrow-light">Escrow summary</p>
            <div className="kz-escrow-amount">{(rewardUsdc || 0).toFixed(2)}<span>USDC</span></div>
            <dl className="kz-dl mt-5">
              <div><dt>Network</dt><dd>{chain.name}</dd></div>
              <div><dt>Token</dt><dd className="kz-mono">USDC {chain.usdc.slice(0, 6)}…{chain.usdc.slice(-4)}</dd></div>
              <div><dt>Platform fee</dt><dd>{fee.toFixed(2)} USDC</dd></div>
              <div><dt>Mode</dt><dd>{state.demo ? "Judge Demo (no funds needed)" : "On-chain escrow"}</dd></div>
            </dl>
            <button className="kz-btn kz-btn-lime w-full mt-6" disabled={busy}>{busy ? "Confirming…" : "Create & lock USDC"}</button>
            {status ? <p className="text-sm mt-3 opacity-90">{status}</p> : null}
          </div>
        </aside>
      </form>
    </>
  );
}
