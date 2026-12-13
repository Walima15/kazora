"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { StreakBanner } from "@/components/StreakBanner";
import { GigCard } from "@/components/GigCard";
import { CATEGORIES, type Gig, type GigCategory } from "@/lib/types";

export function BrowseClient() {
  const [gigs, setGigs] = useState<Gig[]>([]);
  const [category, setCategory] = useState<GigCategory | "All">("All");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true);
      const params = new URLSearchParams();
      if (category !== "All") params.set("category", category);
      if (q) params.set("q", q);
      fetch(`/api/gigs?${params}`).then((r) => r.json()).then((d) => setGigs(d.gigs || [])).finally(() => setLoading(false));
    }, 150);
    return () => clearTimeout(t);
  }, [category, q]);

  const stats = useMemo(() => {
    const escrowed = gigs.filter((g) => ["funded", "claimed", "submitted"].includes(g.status)).reduce((a, g) => a + g.rewardUsdc, 0);
    const settled = gigs.filter((g) => g.status === "completed").reduce((a, g) => a + g.rewardUsdc, 0);
    return { escrowed, settled, open: gigs.filter((g) => g.status === "funded").length };
  }, [gigs]);

  return (
    <>
      <section className="kz-hero">
        <div className="kz-container grid lg:grid-cols-[1.25fr_1fr] gap-10 items-center py-14">
          <div>
            <p className="kz-eyebrow kz-eyebrow-light mb-4">USDC escrow · Arbitrum &amp; Base</p>
            <h1 className="kz-display">Local work,<br />settled in <em>digital dollars.</em></h1>
            <p className="kz-hero-sub mt-5">Kazora is a micro-gig marketplace where every reward is locked in USDC escrow before work starts, and released to the solver the moment proof is approved. No chasing payments, no volatile tokens.</p>
            <div className="flex flex-wrap gap-3 mt-8">
              <Link href="/post" className="kz-btn kz-btn-lime">Post &amp; fund a gig</Link>
              <a href="#market" className="kz-btn kz-btn-outline-light">Browse open gigs</a>
            </div>
          </div>
          <div className="kz-hero-panel">
            <p className="kz-eyebrow kz-eyebrow-light">Live escrow ledger</p>
            <div className="grid grid-cols-3 gap-3 mt-4">
              <div><div className="kz-stat">{stats.escrowed.toFixed(0)}</div><div className="kz-stat-label">USDC in escrow</div></div>
              <div><div className="kz-stat">{stats.open}</div><div className="kz-stat-label">Open gigs</div></div>
              <div><div className="kz-stat">{stats.settled.toFixed(0)}</div><div className="kz-stat-label">USDC settled</div></div>
            </div>
            <ol className="kz-steps mt-6">
              <li><b>1</b> Poster locks USDC in the KazoraEscrow contract</li>
              <li><b>2</b> A solver claims the gig and submits proof</li>
              <li><b>3</b> Poster checks the list and releases the payout</li>
            </ol>
          </div>
        </div>
      </section>

      <StreakBanner />

      <section id="market" className="kz-container pb-16">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <h2 className="kz-h2">Open marketplace</h2>
          <input className="kz-input max-w-xs" placeholder="Search gigs, places, skills…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-4">
          {(["All", ...CATEGORIES] as const).map((c) => (
            <button key={c} className={`kz-filter ${category === c ? "is-active" : ""}`} onClick={() => setCategory(c)}>{c}</button>
          ))}
        </div>
        {loading ? (
          <div className="kz-card p-10 text-center kz-muted">Loading gigs…</div>
        ) : gigs.length === 0 ? (
          <div className="kz-card p-10 text-center kz-muted">No gigs match that filter.</div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{gigs.map((g) => <GigCard key={g.id} gig={g} />)}</div>
        )}
      </section>
    </>
  );
}
