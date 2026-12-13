"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useWalletContext } from "@/components/Providers";
import { StatusPill } from "@/components/GigCard";
import { TxLink } from "@/components/TxLink";
import { getChain } from "@/lib/chains";
import type { Gig } from "@/lib/types";

const FLOW = ["funded", "claimed", "submitted", "completed"] as const;
const FLOW_LABEL = ["Escrowed", "Claimed", "Proof", "Settled"];

export function GigDetailClient({ id }: { id: string }) {
  const { state, ensureUser, fundEscrow, releaseEscrow, busy } = useWalletContext();
  const [gig, setGig] = useState<Gig | null>(null);
  const [proofUrl, setProofUrl] = useState("");
  const [proofNote, setProofNote] = useState("");
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    fetch(`/api/gigs/${id}`).then((r) => r.json()).then((data) => { if (live) setGig(data.gig || null); });
    return () => { live = false; };
  }, [id]);

  async function claim() {
    const user = await ensureUser("solver");
    const res = await fetch(`/api/gigs/${id}/claim`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ solverUid: user.uid, solverUsername: user.username }) });
    const data = await res.json();
    if (!res.ok) setMsg(data.error); else { setGig(data.gig); setMsg("Gig claimed. The reward is already locked in escrow for you."); }
  }

  async function submitProof() {
    const user = await ensureUser("solver");
    const res = await fetch(`/api/gigs/${id}/proof`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ solverUid: user.uid, proofUrl, proofNote }) });
    const data = await res.json();
    if (!res.ok) setMsg(data.error); else { setGig(data.gig); setMsg("Proof submitted. The poster has been asked to review it."); }
  }

  async function fund() {
    if (!gig) return;
    try { const r = await fundEscrow(gig); setGig(r.gig); setMsg(`${gig.rewardUsdc.toFixed(2)} USDC locked in escrow.`); } catch {}
  }

  async function release() {
    if (!gig) return;
    try { const r = await releaseEscrow(gig); setGig(r.gig); setMsg(`${gig.rewardUsdc.toFixed(2)} USDC released to @${gig.solverUsername}.`); } catch (e) { setMsg(e instanceof Error ? e.message : "Release failed"); }
  }

  async function share() {
    if (!gig) return;
    const url = `${window.location.origin}/gigs/${gig.shareSlug}`;
    try { await navigator.clipboard.writeText(url); setMsg("Share link copied."); } catch { setMsg(url); }
  }

  if (!gig) return <div className="kz-container py-16"><div className="kz-card p-10 kz-muted">Loading gig…</div></div>;

  const chain = getChain(gig.chain);
  const stepIndex = FLOW.indexOf(gig.status as (typeof FLOW)[number]);
  const isPoster = state.user?.uid === gig.posterUid;
  const isSolver = state.user?.uid === gig.solverUid;
  const required = gig.checklist.filter((c) => c.required);
  const allChecked = required.every((c) => checked[c.id]);

  return (
    <div className="kz-container py-10 pb-20">
      <Link href="/" className="kz-muted text-sm">← Marketplace</Link>
      <div className="grid lg:grid-cols-[1.6fr_1fr] gap-6 mt-4">
        <div className="space-y-5">
          <div className="kz-card p-7">
            <div className="flex flex-wrap items-center gap-2"><span className="kz-chip">{gig.category}</span><StatusPill status={gig.status} /><span className="kz-meta">{gig.location || "Remote"}</span></div>
            <h1 className="kz-h1 mt-4">{gig.title}</h1>
            <p className="mt-4 leading-relaxed text-[15px]">{gig.description}</p>
            <div className="kz-progress mt-7">
              {FLOW_LABEL.map((l, i) => <div key={l} className={`kz-progress-step ${i <= stepIndex ? "is-done" : ""}`}><span />{l}</div>)}
            </div>
          </div>

          <div className="kz-card p-7">
            <div className="flex items-center justify-between"><h2 className="kz-h3">Verification checklist</h2><span className="kz-meta">{required.length} required</span></div>
            <ul className="mt-4 space-y-2">
              {gig.checklist.map((c) => (
                <li key={c.id}>
                  <label className={`kz-check ${checked[c.id] ? "is-on" : ""}`}>
                    <input type="checkbox" checked={Boolean(checked[c.id])} disabled={!(isPoster && gig.status === "submitted")} onChange={(e) => setChecked((s) => ({ ...s, [c.id]: e.target.checked }))} />
                    <span>{c.label}</span>
                    <em>{c.required ? "Required" : "Optional"}</em>
                  </label>
                </li>
              ))}
            </ul>
            {gig.proofNote || gig.proofUrl ? (
              <div className="kz-proof mt-5">
                <p className="kz-eyebrow">Submitted proof · @{gig.solverUsername}</p>
                {gig.proofUrl ? <a className="kz-link break-all text-sm font-semibold" href={gig.proofUrl} target="_blank" rel="noreferrer">{gig.proofUrl}</a> : null}
                {gig.proofNote ? <p className="text-sm mt-2">{gig.proofNote}</p> : null}
              </div>
            ) : null}
          </div>

          {gig.status === "claimed" && isSolver ? (
            <div className="kz-card p-7 space-y-3">
              <h2 className="kz-h3">Submit your proof</h2>
              <input className="kz-input" placeholder="Link to your deliverable (Drive, Gist, photo…)" value={proofUrl} onChange={(e) => setProofUrl(e.target.value)} />
              <textarea className="kz-input min-h-24" placeholder="What you delivered, and how it meets each check" value={proofNote} onChange={(e) => setProofNote(e.target.value)} />
              <button className="kz-btn kz-btn-dark w-full" onClick={submitProof}>Submit proof for review</button>
            </div>
          ) : null}
        </div>

        <aside className="space-y-5">
          <div className="kz-card kz-escrow p-7">
            <p className="kz-eyebrow kz-eyebrow-light">Escrowed reward</p>
            <div className="kz-escrow-amount">{gig.rewardUsdc.toFixed(2)}<span>USDC</span></div>
            <dl className="kz-dl mt-5">
              <div><dt>Network</dt><dd>{chain.name}</dd></div>
              <div><dt>Settlement</dt><dd>{gig.settlement === "onchain" ? "On-chain, verified" : gig.fundTxHash ? "Judge Demo" : "Not funded"}</dd></div>
              <div><dt>Escrow tx</dt><dd><TxLink hash={gig.fundTxHash} chain={gig.chain} mode={gig.settlement} /></dd></div>
              {gig.payoutTxHash ? <div><dt>Payout tx</dt><dd><TxLink hash={gig.payoutTxHash} chain={gig.chain} mode={gig.settlement} /></dd></div> : null}
              <div><dt>Poster</dt><dd>@{gig.posterUsername}</dd></div>
              {gig.solverUsername ? <div><dt>Solver</dt><dd>@{gig.solverUsername}</dd></div> : null}
              <div><dt>Turnaround</dt><dd>{gig.turnaroundHours} hours</dd></div>
            </dl>
            <div className="space-y-2 mt-6">
              {gig.status === "open" && (isPoster || !state.user) ? <button className="kz-btn kz-btn-lime w-full" disabled={busy} onClick={fund}>{busy ? "Confirming…" : "Lock USDC in escrow"}</button> : null}
              {gig.status === "funded" && !isPoster ? <button className="kz-btn kz-btn-lime w-full" disabled={busy} onClick={claim}>Claim this gig</button> : null}
              {gig.status === "funded" && isPoster ? <p className="text-sm opacity-80">Waiting for a solver to claim. Your USDC stays locked until you release it.</p> : null}
              {gig.status === "submitted" && isPoster ? <button className="kz-btn kz-btn-lime w-full" disabled={busy || !allChecked} onClick={release}>{busy ? "Releasing…" : allChecked ? "Approve & release payout" : "Tick every required check"}</button> : null}
              {gig.status === "submitted" && !isPoster ? <p className="text-sm opacity-80">Proof is with the poster for review.</p> : null}
              {gig.status === "completed" ? <p className="kz-settled">Settled. {gig.rewardUsdc.toFixed(2)} USDC paid to @{gig.solverUsername}.</p> : null}
              <button className="kz-btn kz-btn-outline-light w-full" onClick={share}>Copy share link</button>
            </div>
          </div>
          {msg ? <div className="kz-toast">{msg}</div> : null}
        </aside>
      </div>
    </div>
  );
}
