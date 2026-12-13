"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/AppHeader";
import { useWalletContext } from "@/components/Providers";
import { BADGE_LADDER } from "@/lib/types";

type User = { uid: string; username: string; completedGigs: number; earnedUsdc?: number; reputation: number; badges: string[]; streakDays: number };

export function ProfileClient() {
  const { state, enterDemo, connectWallet } = useWalletContext();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    if (!state.user) return;
    fetch("/api/me", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(state.user) }).then((r) => r.json()).then((d) => setUser(d.user));
  }, [state.user]);

  return (
    <>
      <PageHeader eyebrow="Profile" title="Reputation you can bank on." subtitle="Every settled gig, streak day and badge is tied to your wallet address." />
      <section className="kz-container pb-20">
        {!state.user ? (
          <div className="kz-card p-10 text-center max-w-xl">
            <p className="kz-muted mb-5">Connect a wallet, or explore with a demo identity.</p>
            <div className="flex flex-wrap justify-center gap-3">
              <button className="kz-btn kz-btn-dark" onClick={() => connectWallet()}>Connect wallet</button>
              <button className="kz-btn kz-btn-ghost" onClick={() => enterDemo("solver")}>Demo solver</button>
            </div>
          </div>
        ) : (
          <div className="grid lg:grid-cols-[1.2fr_1fr] gap-6">
            <div className="kz-card p-7">
              <p className="kz-eyebrow">{state.kind === "wallet" ? "Connected wallet" : "Demo identity"}</p>
              <h2 className="kz-h1 mt-2">@{user?.username || state.user.username}</h2>
              <p className="kz-mono kz-muted text-xs mt-2 break-all">{state.user.uid}</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-7">
                {[
                  ["Settled gigs", user?.completedGigs ?? 0],
                  ["USDC earned", (user?.earnedUsdc ?? 0).toFixed(2)],
                  ["Streak", `${user?.streakDays ?? 0}d`],
                  ["Reputation", user?.reputation ?? 60],
                ].map(([l, v]) => (
                  <div key={l as string} className="kz-metric"><div className="kz-metric-v">{v}</div><div className="kz-metric-l">{l}</div></div>
                ))}
              </div>
            </div>
            <div className="kz-card p-7">
              <h3 className="kz-h3">Badge ladder</h3>
              <ul className="mt-4 space-y-2">
                {BADGE_LADDER.map((b) => {
                  const earned = (user?.completedGigs || 0) >= b.min;
                  return (
                    <li key={b.name} className={`kz-badge-row ${earned ? "is-earned" : ""}`}>
                      <span className="kz-badge-mark">{b.mark}</span>
                      <span className="font-semibold flex-1">{b.name}</span>
                      <span className="text-xs kz-muted">{earned ? "Earned" : `${b.min}+ gigs`}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
